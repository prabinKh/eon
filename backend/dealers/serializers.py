from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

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


class TeamMemberSerializer(serializers.ModelSerializer):
    """Sales people and customer-service staff, managed by the main admin."""
    phone = serializers.CharField(source='phone_number', required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    dealer_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'phone', 'role', 'is_active', 'password', 'dealer_count', 'created_at', 'last_login')
        read_only_fields = ('id', 'created_at', 'last_login')

    def validate_role(self, value):
        if value not in TEAM_ROLES:
            raise serializers.ValidationError('Role must be "sales" or "support".')
        return value

    def validate(self, attrs):
        email = attrs.get('email')
        if email:
            attrs['email'] = email.strip().lower()
            _check_unique_email(attrs['email'], self.instance)
        _check_password(attrs.get('password'))
        if not self.instance and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Set a password for the new login.'})
        return attrs

    def create(self, validated_data):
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
    contact_name = serializers.CharField(source='user.name')
    email = serializers.EmailField(source='user.email')
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    sales_person = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='sales'), required=False, allow_null=True,
    )
    sales_person_name = serializers.CharField(source='sales_person.name', read_only=True, default=None)
    sales_person_email = serializers.CharField(source='sales_person.email', read_only=True, default=None)
    sales_person_phone = serializers.CharField(source='sales_person.phone_number', read_only=True, default=None)

    class Meta:
        model = DealerProfile
        fields = (
            'id', 'business_name', 'contact_name', 'email', 'password', 'phone', 'address', 'notes',
            'is_active', 'sales_person', 'sales_person_name', 'sales_person_email', 'sales_person_phone',
            'last_message', 'last_message_at', 'unread_for_dealer', 'unread_for_staff', 'created_at',
        )
        read_only_fields = ('id', 'last_message', 'last_message_at', 'unread_for_dealer', 'unread_for_staff', 'created_at')

    def validate(self, attrs):
        user_data = attrs.get('user', {})
        if 'email' in user_data:
            user_data['email'] = user_data['email'].strip().lower()
            _check_unique_email(user_data['email'], self.instance.user if self.instance else None)
        _check_password(attrs.get('password'))
        if not self.instance and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Set a password for the dealer login.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        user_data = validated_data.pop('user')
        password = validated_data.pop('password')
        from company.models import Company
        company = Company.resolve_from_request(self.context['request'])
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


class DealerMessageSerializer(serializers.ModelSerializer):
    attachments = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = DealerMessage
        fields = ('id', 'dealer', 'sender_name', 'sender_role', 'text', 'attachments', 'is_mine', 'created_at')

    def get_attachments(self, obj):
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
    class Meta:
        model = QueryReply
        fields = ('id', 'author_name', 'from_customer', 'text', 'created_at')


class CustomerQuerySerializer(serializers.ModelSerializer):
    replies = QueryReplySerializer(many=True, read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.name', read_only=True, default=None)
    has_account = serializers.SerializerMethodField()
    enquiry_type_label = serializers.CharField(source='get_enquiry_type_display', read_only=True)

    class Meta:
        model = CustomerQuery
        fields = (
            'id', 'name', 'email', 'phone', 'enquiry_type', 'enquiry_type_label', 'subject', 'message', 'product_name', 'page_url',
            'status', 'assigned_to', 'assigned_to_name', 'has_account', 'replies', 'created_at', 'updated_at',
        )
        read_only_fields = ('id', 'status', 'assigned_to', 'created_at', 'updated_at')

    def get_has_account(self, obj):
        return obj.user_id is not None

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError('Please write a little more about what you need.')
        return value
