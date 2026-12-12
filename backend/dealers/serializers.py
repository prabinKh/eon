from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from .chat import can_still_change, edit_deadline, product_card, quote
from .models import CustomerQuery, DealerMessage, DealerProfile, QueryReply

User = get_user_model()

TEAM_ROLES = ('sales', 'support')


def _check_unique_email(email, exclude_user=None):
    qs = User.objects.filter(email__iexact=email)
    if exclude_user is not None:
        qs = qs.exclude(pk=exclude_user.pk)
    if qs.exists():
        raise serializers.ValidationError({'email': 'An account with this email already exists.'})


def _check_password(password):
    if password and len(password) < 8:
        raise serializers.ValidationError({'password': 'Password must be at least 8 characters.'})


ROLE_LABELS = dict(User.ROLE_CHOICES) if hasattr(User, 'ROLE_CHOICES') else {}


def promotion_block(user, target):
    """Why an existing website account cannot be given `target` access, or None when it can."""
    if user.is_superuser or user.role in ('superadmin', 'company_admin'):
        return 'This is an admin account.'
    if user.role == 'dealer' or hasattr(user, 'dealer_profile'):
        return 'Already a dealer.' if target == 'dealer' else 'This account is a dealer. Remove their dealer access first.'
    if user.role == target:
        return f'Already {ROLE_LABELS.get(target, target).lower()}.'
    if user.role in TEAM_ROLES and target == 'dealer':
        return f'This account is {ROLE_LABELS.get(user.role, user.role).lower()}. Remove that access first.'
    return None


class AccountLookupSerializer(serializers.ModelSerializer):
    """An existing website account, as the admin sees it when choosing whom to give access to."""
    phone = serializers.CharField(source='phone_number', read_only=True)
    role_label = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'phone', 'role', 'role_label', 'is_active', 'created_at', 'last_login')

    def get_role_label(self, obj):
        return ROLE_LABELS.get(obj.role, obj.role)


def _existing_user_field():
    return serializers.PrimaryKeyRelatedField(queryset=User.objects.all(), write_only=True, required=False, allow_null=True)


class TeamMemberSerializer(serializers.ModelSerializer):
    """Sales people and customer-service staff, managed by the main admin."""
    phone = serializers.CharField(source='phone_number', required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    dealer_count = serializers.IntegerField(read_only=True, default=0)
    # Give access to someone who already has a website account instead of making a new login
    existing_user = _existing_user_field()

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'phone', 'role', 'is_active', 'password', 'dealer_count', 'created_at',
                  'last_login', 'existing_user')
        read_only_fields = ('id', 'created_at', 'last_login')
        extra_kwargs = {'name': {'required': False}, 'email': {'required': False}}

    def validate_role(self, value):
        if value not in TEAM_ROLES:
            raise serializers.ValidationError('Role must be "sales" or "support".')
        return value

    def validate(self, attrs):
        existing = attrs.get('existing_user')
        if existing and not self.instance:
            if not attrs.get('role'):
                raise serializers.ValidationError({'role': 'Choose sales or support.'})
            reason = promotion_block(existing, attrs['role'])
            if reason:
                raise serializers.ValidationError({'existing_user': reason})
            attrs.pop('email', None)  # the account keeps its own email
            _check_password(attrs.get('password'))
            return attrs
        attrs.pop('existing_user', None)
        email = attrs.get('email')
        if email:
            attrs['email'] = email.strip().lower()
            _check_unique_email(attrs['email'], self.instance)
        if not self.instance:
            if not attrs.get('name'):
                raise serializers.ValidationError({'name': 'Enter a name.'})
            if not email:
                raise serializers.ValidationError({'email': 'Enter the login email.'})
        _check_password(attrs.get('password'))
        if not self.instance and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Set a password for the new login.'})
        return attrs

    def create(self, validated_data):
        existing = validated_data.pop('existing_user', None)
        if existing:
            # Their own login keeps working: same email, same password unless a new one is set
            existing.role = validated_data['role']
            existing.is_active = validated_data.get('is_active', True)
            if validated_data.get('name'):
                existing.name = validated_data['name']
            if validated_data.get('phone_number'):
                existing.phone_number = validated_data['phone_number']
            if validated_data.get('password'):
                existing.set_password(validated_data['password'])
            existing.save()
            return existing
        password = validated_data.pop('password')
        request = self.context['request']
        from company.models import Company
        user = User(
            email=validated_data['email'], name=validated_data.get('name', ''),
            phone_number=validated_data.get('phone_number', ''), role=validated_data['role'],
            is_active=validated_data.get('is_active', True), email_verified=True,
            company=Company.resolve_from_request(request),
        )
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', '')
        for field in ('name', 'email', 'phone_number', 'role', 'is_active'):
            if field in validated_data:
                setattr(instance, field, validated_data[field])
        if password:
            instance.set_password(password)
        instance.save()
        if instance.role != 'sales':
            # A person who is no longer in sales keeps no dealers
            DealerProfile.objects.filter(sales_person=instance).update(sales_person=None)
        return instance


class DealerSerializer(serializers.ModelSerializer):
    contact_name = serializers.CharField(source='user.name', required=False)
    email = serializers.EmailField(source='user.email', required=False)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    existing_user = _existing_user_field()
    sales_person = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='sales'), required=False, allow_null=True,
    )
    sales_person_name = serializers.CharField(source='sales_person.name', read_only=True, default=None)
    sales_person_email = serializers.CharField(source='sales_person.email', read_only=True, default=None)
    sales_person_phone = serializers.CharField(source='sales_person.phone_number', read_only=True, default=None)

    class Meta:
        model = DealerProfile
        fields = (
            'id', 'business_name', 'contact_name', 'email', 'password', 'existing_user', 'phone', 'address', 'notes',
            'is_active', 'sales_person', 'sales_person_name', 'sales_person_email', 'sales_person_phone',
            'last_message', 'last_message_at', 'unread_for_dealer', 'unread_for_staff', 'created_at',
        )
        read_only_fields = ('id', 'last_message', 'last_message_at', 'unread_for_dealer', 'unread_for_staff', 'created_at')

    def validate(self, attrs):
        existing = attrs.get('existing_user')
        if existing and not self.instance:
            reason = promotion_block(existing, 'dealer')
            if reason:
                raise serializers.ValidationError({'existing_user': reason})
            attrs.get('user', {}).pop('email', None)
            _check_password(attrs.get('password'))
            return attrs
        attrs.pop('existing_user', None)
        user_data = attrs.get('user', {})
        if not self.instance and not (user_data.get('name') and user_data.get('email')):
            raise serializers.ValidationError({'email': 'Enter the contact person and login email.'})
        if 'email' in user_data:
            user_data['email'] = user_data['email'].strip().lower()
            _check_unique_email(user_data['email'], self.instance.user if self.instance else None)
        _check_password(attrs.get('password'))
        if not self.instance and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Set a password for the dealer login.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        user_data = validated_data.pop('user', {})
        existing = validated_data.pop('existing_user', None)
        password = validated_data.pop('password', '')
        from company.models import Company
        company = Company.resolve_from_request(self.context['request'])
        if existing:
            existing.role = 'dealer'
            existing.is_active = validated_data.get('is_active', True)
            if user_data.get('name'):
                existing.name = user_data['name']
            if not validated_data.get('phone'):
                validated_data['phone'] = existing.phone_number
            if password:
                existing.set_password(password)
            existing.save()
            return DealerProfile.objects.create(user=existing, company=company, **validated_data)
        user = User(
            email=user_data['email'], name=user_data.get('name', ''), role='dealer',
            phone_number=validated_data.get('phone', ''), email_verified=True,
            is_active=validated_data.get('is_active', True), company=company,
        )
        user.set_password(password)
        user.save()
        return DealerProfile.objects.create(user=user, company=company, **validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        password = validated_data.pop('password', '')
        for key, value in validated_data.items():
            setattr(instance, key, value)
        instance.save()
        user = instance.user
        if 'name' in user_data:
            user.name = user_data['name']
        if 'email' in user_data:
            user.email = user_data['email']
        if password:
            user.set_password(password)
        user.is_active = instance.is_active  # a deactivated dealer can no longer log in
        user.save()
        return instance


def _request_user_id(serializer):
    request = serializer.context.get('request')
    return getattr(getattr(request, 'user', None), 'id', None)


class DealerMessageSerializer(serializers.ModelSerializer):
    attachments = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    text = serializers.SerializerMethodField()
    product = serializers.SerializerMethodField()
    reply_to = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    edit_until = serializers.SerializerMethodField()

    class Meta:
        model = DealerMessage
        fields = ('id', 'dealer', 'sender_name', 'sender_role', 'text', 'attachments', 'product', 'reply_to',
                  'is_mine', 'is_deleted', 'edited_at', 'can_edit', 'edit_until', 'created_at')

    def get_text(self, obj):
        return '' if obj.is_deleted else obj.text

    def get_product(self, obj):
        return None if obj.is_deleted else product_card(obj.product)

    def get_reply_to(self, obj):
        r = obj.reply_to
        if not r:
            return None
        return {'id': str(r.id), **quote(r.sender_name, r.text, r.is_deleted, r.product)}

    def get_can_edit(self, obj):
        return (not obj.is_deleted and obj.sender_id is not None
                and obj.sender_id == _request_user_id(self) and can_still_change(obj.created_at))

    def get_edit_until(self, obj):
        return edit_deadline(obj.created_at) if self.get_can_edit(obj) else None

    def get_attachments(self, obj):
        if obj.is_deleted:
            return []
        files = []
        for index, item in enumerate(obj.attachments or []):
            content_type = item.get('content_type', '')
            files.append({
                'name': item.get('name', 'file'),
                'size': item.get('size', 0),
                'content_type': content_type,
                'is_image': content_type.startswith('image/'),
                'url': f"/api/dealers/files/{obj.id}/{index}/",
            })
        return files

    def get_is_mine(self, obj):
        request = self.context.get('request')
        return bool(request and obj.sender_id == getattr(request.user, 'id', None))


class QueryReplySerializer(serializers.ModelSerializer):
    text = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    reply_to = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    edit_until = serializers.SerializerMethodField()

    class Meta:
        model = QueryReply
        fields = ('id', 'author_name', 'from_customer', 'text', 'reply_to', 'is_mine', 'is_deleted',
                  'edited_at', 'can_edit', 'edit_until', 'created_at')

    def get_text(self, obj):
        return '' if obj.is_deleted else obj.text

    def get_is_mine(self, obj):
        return obj.author_id is not None and obj.author_id == _request_user_id(self)

    def get_reply_to(self, obj):
        if obj.quotes_enquiry:
            q = obj.query
            return {'id': 'enquiry', **quote(q.name, q.message, False, q.product)}
        r = obj.reply_to
        if not r:
            return None
        return {'id': str(r.id), **quote(r.author_name, r.text, r.is_deleted)}

    def get_can_edit(self, obj):
        return not obj.is_deleted and self.get_is_mine(obj) and can_still_change(obj.created_at)

    def get_edit_until(self, obj):
        return edit_deadline(obj.created_at) if self.get_can_edit(obj) else None


class CustomerQuerySerializer(serializers.ModelSerializer):
    replies = QueryReplySerializer(many=True, read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.name', read_only=True, default=None)
    has_account = serializers.SerializerMethodField()
    sender_type = serializers.SerializerMethodField()
    enquiry_type_label = serializers.CharField(source='get_enquiry_type_display', read_only=True)
    product = serializers.SerializerMethodField()
    # Write-only: the product page the enquiry was sent from
    product_slug = serializers.CharField(write_only=True, required=False, allow_blank=True)
    is_mine = serializers.SerializerMethodField()
    can_edit_message = serializers.SerializerMethodField()

    class Meta:
        model = CustomerQuery
        fields = (
            'id', 'name', 'email', 'phone', 'enquiry_type', 'enquiry_type_label', 'subject', 'message', 'product_name', 'page_url',
            'status', 'assigned_to', 'assigned_to_name', 'has_account', 'sender_type', 'replies', 'created_at', 'updated_at',
            'product', 'product_slug', 'is_mine', 'message_edited_at', 'can_edit_message',
        )
        read_only_fields = ('id', 'status', 'assigned_to', 'created_at', 'updated_at')

    def get_has_account(self, obj):
        return obj.user_id is not None

    def get_sender_type(self, obj):
        """guest = sent without logging in, dealer = sent from a dealer login, customer = any other login."""
        if obj.user_id is None:
            return 'guest'
        return 'dealer' if getattr(obj.user, 'role', '') == 'dealer' else 'customer'

    def get_product(self, obj):
        return product_card(obj.product)

    def get_is_mine(self, obj):
        return obj.user_id is not None and obj.user_id == _request_user_id(self)

    def get_can_edit_message(self, obj):
        return self.get_is_mine(obj) and can_still_change(obj.created_at)

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError('Please write a little more about what you need.')
        return value
