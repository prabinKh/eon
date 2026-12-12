import mimetypes
import os
import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from account.permissions import IsStoreAdmin, is_store_admin
from efrontend.models import Product

from .chat import DELETED_TEXT, can_still_change, find_product
from .models import CustomerQuery, DealerMessage, DealerProfile, QueryReply
from .permissions import (
    IsAdminOrSales, IsAdminOrSupport, can_access_dealer, dealer_profile_of, is_sales, is_support,
)
from .serializers import (
    AccountLookupSerializer, CustomerQuerySerializer, DealerMessageSerializer, DealerSerializer, TeamMemberSerializer,
    promotion_block,
)

User = get_user_model()

# Files dealers and sales people may exchange (no scripts, web pages or programs)
ALLOWED_FILE_EXTENSIONS = {
    'jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic', 'bmp',
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt', 'rtf', 'odt', 'ods',
    'zip', 'rar', '7z',
    'mp4', 'mov', 'webm', 'm4v', 'mp3', 'wav', 'm4a', 'ogg',
    'dwg', 'dxf',
}
MAX_FILE_BYTES = 25 * 1024 * 1024
MAX_FILES_PER_MESSAGE = 10
LOW_STOCK_THRESHOLD = 5


def private_files_root():
    """Dealer files live outside the public /media folder and are only served after a permission check."""
    return Path(getattr(settings, 'PRIVATE_MEDIA_ROOT', Path(settings.BASE_DIR) / 'private_media'))


def _sender_role(user):
    if is_store_admin(user):
        return 'admin'
    return getattr(user, 'role', '') or 'user'


# ---------------------------------------------------------------------------
# Main admin: sales people and customer-service staff
# ---------------------------------------------------------------------------
def _keep_account(request):
    return request.query_params.get('keep_account') in ('1', 'true')


class TeamMemberViewSet(viewsets.ModelViewSet):
    serializer_class = TeamMemberSerializer
    permission_classes = [IsStoreAdmin]

    def get_queryset(self):
        qs = User.objects.filter(role__in=('sales', 'support')).annotate(
            dealer_count=Count('assigned_dealers', distinct=True)
        ).order_by('role', 'name')
        role = self.request.query_params.get('role')
        if role in ('sales', 'support'):
            qs = qs.filter(role=role)
        return qs

    def perform_destroy(self, instance):
        DealerProfile.objects.filter(sales_person=instance).update(sales_person=None)
        if _keep_account(self.request):
            # Only the sales / support access goes; their website login stays as a normal customer
            instance.role = 'customer'
            instance.save(update_fields=['role', 'updated_at'])
        else:
            instance.delete()

    @action(detail=False, methods=['get'])
    def lookup(self, request):
        """Find website accounts by name, email or phone to give them dealer, sales or support access."""
        q = request.query_params.get('q', '').strip()
        target = request.query_params.get('for', '')
        if len(q) < 2:
            return Response([])
        digits = ''.join(ch for ch in q if ch.isdigit())
        match = Q(name__icontains=q) | Q(email__icontains=q)
        if len(digits) >= 4:
            match |= Q(phone_number__icontains=digits)
        users = (User.objects.filter(match).select_related('dealer_profile')
                 .order_by('-last_login', 'name')[:10])
        rows = []
        for u in users:
            row = AccountLookupSerializer(u).data
            row['blocked'] = promotion_block(u, target) if target in ('dealer', 'sales', 'support') else None
            rows.append(row)
        return Response(rows)


# ---------------------------------------------------------------------------
# Dealers: admin manages all, a sales person sees only the dealers assigned to them
# ---------------------------------------------------------------------------
class DealerViewSet(viewsets.ModelViewSet):
    serializer_class = DealerSerializer
    permission_classes = [IsAdminOrSales]

    def get_queryset(self):
        qs = DealerProfile.objects.select_related('user', 'sales_person')
        user = self.request.user
        if not is_store_admin(user):
            qs = qs.filter(sales_person=user)
        params = self.request.query_params
        if params.get('sales_person'):
            qs = qs.filter(sales_person_id=params['sales_person'])
        if params.get('unassigned') == 'true':
            qs = qs.filter(sales_person__isnull=True)
        search = params.get('q', '').strip()
        if search:
            qs = qs.filter(
                Q(business_name__icontains=search) | Q(user__name__icontains=search)
                | Q(user__email__icontains=search) | Q(phone__icontains=search)
            )
        return qs.order_by(F('last_message_at').desc(nulls_last=True), 'business_name')

    def get_permissions(self):
        # Sales people may only look; creating, editing and removing dealers is for the main admin
        if self.action in ('list', 'retrieve', 'summary'):
            return [IsAdminOrSales()]
        return [IsStoreAdmin()]

    def perform_destroy(self, instance):
        if _keep_account(self.request):
            # Dealer access (profile and its messages) goes; the person keeps a normal website login
            user = instance.user
            instance.delete()
            user.role = 'customer'
            user.is_active = True
            user.save(update_fields=['role', 'is_active', 'updated_at'])
        else:
            instance.user.delete()  # removes the login together with the profile and its messages

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Unread counts for the sales portal / admin badge."""
        qs = self.get_queryset()
        return Response({
            'dealers': qs.count(),
            'unread': qs.aggregate(total=Sum('unread_for_staff'))['total'] or 0,
        })


# ---------------------------------------------------------------------------
# Conversation between a dealer and their sales person (admin can join)
# ---------------------------------------------------------------------------
def _get_dealer_for(request, dealer_id):
    dealer = get_object_or_404(DealerProfile.objects.select_related('user', 'sales_person'), pk=dealer_id)
    if not can_access_dealer(request.user, dealer):
        raise Http404
    return dealer


class DealerMessagesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, dealer_id):
        dealer = _get_dealer_for(request, dealer_id)
        qs = dealer.messages.select_related('product__brand', 'product__category', 'reply_to__product')
        since = request.query_params.get('since')
        if since:
            qs = qs.filter(created_at__gt=since)
        else:
            qs = qs.order_by('-created_at')[:200][::-1]  # latest 200, oldest first
        return Response(DealerMessageSerializer(qs, many=True, context={'request': request}).data)

    def post(self, request, dealer_id):
        dealer = _get_dealer_for(request, dealer_id)
        user = request.user
        text = (request.data.get('text') or '').strip()
        files = request.FILES.getlist('files')
        product = None
        if request.data.get('product_slug'):
            product = find_product(request.data.get('product_slug'), dealer.company)
            if not product:
                raise ValidationError({'product_slug': 'That product is not available.'})
        reply_to = None
        if request.data.get('reply_to'):
            reply_to = dealer.messages.filter(pk=_uuid_or_none(request.data.get('reply_to'))).first()
            if not reply_to:
                raise ValidationError({'reply_to': 'The message you are replying to was not found.'})
        if not text and not files and not product:
            raise ValidationError({'text': 'Write a message or attach a file.'})
        if len(files) > MAX_FILES_PER_MESSAGE:
            raise ValidationError({'files': f'Send at most {MAX_FILES_PER_MESSAGE} files at a time.'})
        for upload in files:
            ext = upload.name.rsplit('.', 1)[-1].lower() if '.' in upload.name else ''
            if ext not in ALLOWED_FILE_EXTENSIONS:
                raise ValidationError({'files': f'"{upload.name}": this file type is not allowed.'})
            if upload.size > MAX_FILE_BYTES:
                raise ValidationError({'files': f'"{upload.name}" is larger than 25 MB.'})

        folder = private_files_root() / 'dealer-files' / str(dealer.id)
        folder.mkdir(parents=True, exist_ok=True)
        attachments = []
        for upload in files:
            ext = upload.name.rsplit('.', 1)[-1].lower()
            stored = f"{uuid.uuid4().hex}.{ext}"
            with open(folder / stored, 'wb') as out:
                for chunk in upload.chunks():
                    out.write(chunk)
            attachments.append({
                'name': os.path.basename(upload.name)[:200],
                'size': upload.size,
                'content_type': upload.content_type or mimetypes.guess_type(upload.name)[0] or 'application/octet-stream',
                'path': f"dealer-files/{dealer.id}/{stored}",
            })

        from_dealer = dealer.user_id == user.id
        with transaction.atomic():
            message = DealerMessage.objects.create(
                dealer=dealer, sender=user, sender_name=user.name or user.email,
                sender_role='dealer' if from_dealer else _sender_role(user),
                text=text, attachments=attachments, product=product, reply_to=reply_to,
            )
            preview = text or (f'Product: {product.name}' if product else ', '.join(a['name'] for a in attachments))
            DealerProfile.objects.filter(pk=dealer.pk).update(
                last_message=preview[:255], last_message_at=message.created_at,
                unread_for_staff=F('unread_for_staff') + (1 if from_dealer else 0),
                unread_for_dealer=F('unread_for_dealer') + (0 if from_dealer else 1),
            )
        return Response(DealerMessageSerializer(message, context={'request': request}).data, status=status.HTTP_201_CREATED)


def _uuid_or_none(value):
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError):
        return None


def _check_can_change(author_id, user, created_at):
    if author_id != user.id:
        raise PermissionDenied('You can only change your own messages.')
    if not can_still_change(created_at):
        minutes = getattr(settings, 'CHAT_EDIT_WINDOW_MINUTES', 15)
        raise PermissionDenied(f'Messages can only be edited or deleted within {minutes} minutes of sending.')


class DealerMessageDetailView(APIView):
    """Edit or delete your own message, only within the edit window."""
    permission_classes = [permissions.IsAuthenticated]

    def _get(self, request, dealer_id, message_id):
        dealer = _get_dealer_for(request, dealer_id)
        message = get_object_or_404(dealer.messages.all(), pk=message_id)
        if message.is_deleted:
            raise ValidationError({'detail': 'This message was already deleted.'})
        _check_can_change(message.sender_id, request.user, message.created_at)
        return dealer, message

    def _refresh_preview(self, dealer, message):
        latest = dealer.messages.order_by('-created_at').first()
        if latest and latest.pk == message.pk:
            preview = DELETED_TEXT if message.is_deleted else message.text
            DealerProfile.objects.filter(pk=dealer.pk).update(last_message=(preview or '')[:255])

    def patch(self, request, dealer_id, message_id):
        dealer, message = self._get(request, dealer_id, message_id)
        text = (request.data.get('text') or '').strip()
        if not text:
            raise ValidationError({'text': 'A message cannot be empty. Delete it instead.'})
        message.text = text
        message.edited_at = timezone.now()
        message.save(update_fields=['text', 'edited_at'])
        self._refresh_preview(dealer, message)
        return Response(DealerMessageSerializer(message, context={'request': request}).data)

    def delete(self, request, dealer_id, message_id):
        dealer, message = self._get(request, dealer_id, message_id)
        for item in message.attachments or []:
            try:
                (private_files_root() / item.get('path', '')).unlink(missing_ok=True)
            except (OSError, ValueError):
                pass
        message.is_deleted = True
        message.text = ''
        message.attachments = []
        message.product = None
        message.save(update_fields=['is_deleted', 'text', 'attachments', 'product'])
        self._refresh_preview(dealer, message)
        return Response(DealerMessageSerializer(message, context={'request': request}).data)


class DealerReadView(APIView):
    """Mark the conversation as read for whoever is looking at it."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, dealer_id):
        dealer = _get_dealer_for(request, dealer_id)
        field = 'unread_for_dealer' if dealer.user_id == request.user.id else 'unread_for_staff'
        DealerProfile.objects.filter(pk=dealer.pk).update(**{field: 0})
        return Response({'ok': True})


class DealerFileView(APIView):
    """Download an attachment, only for people who can see the conversation."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, message_id, index):
        message = get_object_or_404(DealerMessage.objects.select_related('dealer'), pk=message_id)
        if not can_access_dealer(request.user, message.dealer):
            raise Http404
        try:
            item = message.attachments[int(index)]
        except (IndexError, ValueError, TypeError):
            raise Http404
        root = private_files_root().resolve()
        path = (root / item['path']).resolve()
        if root not in path.parents or not path.is_file():
            raise Http404
        inline = item.get('content_type', '').startswith(('image/', 'video/', 'audio/')) or item.get('content_type') == 'application/pdf'
        response = FileResponse(open(path, 'rb'), as_attachment=not inline, filename=item.get('name', path.name),
                                content_type=item.get('content_type') or 'application/octet-stream')
        response['X-Content-Type-Options'] = 'nosniff'
        response['Cache-Control'] = 'private, max-age=3600'
        return response


class MyDealerView(APIView):
    """For a logged-in dealer: their profile and assigned sales person."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = dealer_profile_of(request.user)
        if not profile:
            raise Http404
        return Response(DealerSerializer(profile, context={'request': request}).data)


# ---------------------------------------------------------------------------
# Stock overview for sales people and admin
# ---------------------------------------------------------------------------
class StockView(APIView):
    permission_classes = [IsAdminOrSales]

    def get(self, request):
        from company.models import Company
        company = Company.resolve_from_request(request)
        qs = Product.objects.filter(company=company).select_related('category', 'brand')
        if not is_store_admin(request.user):
            qs = qs.filter(is_active=True)  # sales see what customers can buy

        totals = {
            'total': qs.count(),
            'in_stock': qs.filter(stock__gt=LOW_STOCK_THRESHOLD).count(),
            'low_stock': qs.filter(stock__gt=0, stock__lte=LOW_STOCK_THRESHOLD).count(),
            'out_of_stock': qs.filter(stock__lte=0).count(),
        }
        params = request.query_params
        stock_filter = params.get('status')
        if stock_filter == 'out':
            qs = qs.filter(stock__lte=0)
        elif stock_filter == 'low':
            qs = qs.filter(stock__gt=0, stock__lte=LOW_STOCK_THRESHOLD)
        elif stock_filter == 'in':
            qs = qs.filter(stock__gt=LOW_STOCK_THRESHOLD)
        search = params.get('q', '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(brand__name__icontains=search)
                           | Q(brand_name__icontains=search) | Q(category__name__icontains=search))
        if params.get('category'):
            qs = qs.filter(category__slug=params['category'])

        try:
            page = max(1, int(params.get('page', 1)))
        except ValueError:
            page = 1
        page_size = 50
        count = qs.count()
        rows = qs.order_by('stock', 'name')[(page - 1) * page_size: page * page_size]
        results = [{
            'id': str(p.id), 'name': p.name, 'slug': p.slug, 'image': p.image,
            'brand': (p.brand.name if p.brand else p.brand_name) or '',
            'category': p.category.name if p.category else '',
            'price': float(p.price or 0), 'stock': p.stock, 'is_active': p.is_active,
            'stock_status': 'out' if p.stock <= 0 else ('low' if p.stock <= LOW_STOCK_THRESHOLD else 'in'),
        } for p in rows]
        return Response({'totals': totals, 'count': count, 'page': page, 'page_size': page_size,
                         'low_stock_threshold': LOW_STOCK_THRESHOLD, 'results': results})


# ---------------------------------------------------------------------------
# Customer enquiries: anyone can ask, customer service / admin answer
# ---------------------------------------------------------------------------
def _send_reply_email(query, text, staff_name):
    from account.utils import EmailService
    try:
        EmailService._send_email(
            subject=f"Re: {query.subject or 'Your enquiry'}",
            body=f"Hello {query.name},\n\n{text}\n\n— {staff_name}\n\nYour original message:\n{query.message}",
            to_email=query.email,
        )
    except Exception:
        pass  # the reply is still saved and visible in the customer's account


class CustomerQueryViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                           mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class = CustomerQuerySerializer
    throttle_scope = 'public_forms'

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        if self.action in ('list', 'retrieve', 'reply', 'reply_item', 'edit_message'):
            return [permissions.IsAuthenticated()]
        return [IsAdminOrSupport()]

    def get_throttles(self):
        if self.action == 'create' and not (is_store_admin(self.request.user) or is_support(self.request.user)):
            return [ScopedRateThrottle()]
        return []

    def _is_desk(self):
        return is_store_admin(self.request.user) or is_support(self.request.user)

    def get_queryset(self):
        qs = CustomerQuery.objects.select_related('assigned_to', 'user', 'product__brand', 'product__category').prefetch_related(
            'replies__reply_to')
        user = self.request.user
        if not self._is_desk():
            # Customers only ever see their own enquiries
            return qs.filter(Q(user=user) | Q(email__iexact=user.email))
        params = self.request.query_params
        if params.get('status') in ('new', 'open', 'resolved'):
            qs = qs.filter(status=params['status'])
        if params.get('email'):
            qs = qs.filter(email__iexact=params['email'])
        if params.get('type'):
            qs = qs.filter(enquiry_type=params['type'])
        # Who sent it: guest (not logged in), customer (logged in) or dealer
        sender = params.get('sender')
        if sender == 'guest':
            qs = qs.filter(user__isnull=True)
        elif sender == 'dealer':
            qs = qs.filter(user__role='dealer')
        elif sender == 'customer':
            qs = qs.filter(user__isnull=False).exclude(user__role='dealer')
        search = params.get('q', '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search) | Q(phone__icontains=search)
                           | Q(subject__icontains=search) | Q(message__icontains=search) | Q(product_name__icontains=search))
        return qs

    def list(self, request, *args, **kwargs):
        rows = self.get_queryset()[:500]  # newest 500 enquiries
        return Response(self.get_serializer(rows, many=True).data)

    def perform_create(self, serializer):
        from company.models import Company
        user = self.request.user if self.request.user.is_authenticated else None
        company = Company.resolve_from_request(self.request)
        extra = {'company': company, 'user': user}
        product = find_product(serializer.validated_data.pop('product_slug', ''), company)
        if product:
            extra['product'] = product
            if not serializer.validated_data.get('product_name'):
                extra['product_name'] = product.name
        if user:
            extra['name'] = serializer.validated_data.get('name') or user.name or user.email
            extra['email'] = user.email
        serializer.save(**extra)

    def update(self, request, *args, **kwargs):
        """Desk staff change the status or take ownership of an enquiry."""
        query = self.get_object()
        new_status = request.data.get('status')
        if new_status:
            if new_status not in dict(CustomerQuery.STATUS_CHOICES):
                raise ValidationError({'status': 'Unknown status.'})
            query.status = new_status
        if 'assigned_to' in request.data:
            assignee = request.data.get('assigned_to')
            query.assigned_to = get_object_or_404(User, pk=assignee) if assignee else None
        query.save()
        return Response(self.get_serializer(query).data)

    @action(detail=True, methods=['post'])
    def reply(self, request, pk=None):
        query = self.get_object()  # customers can only reach their own enquiries
        text = (request.data.get('text') or '').strip()
        if not text:
            raise ValidationError({'text': 'Write a reply.'})
        user = request.user
        from_customer = not self._is_desk()
        reply_to, quotes_enquiry = None, False
        target = request.data.get('reply_to')
        if target == 'enquiry':
            quotes_enquiry = True
        elif target:
            reply_to = query.replies.filter(pk=_uuid_or_none(target)).first()
            if not reply_to:
                raise ValidationError({'reply_to': 'The message you are replying to was not found.'})
        QueryReply.objects.create(query=query, author=user, author_name=user.name or user.email,
                                  from_customer=from_customer, text=text,
                                  reply_to=reply_to, quotes_enquiry=quotes_enquiry)
        if from_customer:
            query.status = 'open' if query.status == 'resolved' else query.status
        else:
            if query.status == 'new':
                query.status = 'open'
            if not query.assigned_to_id:
                query.assigned_to = user
            _send_reply_email(query, text, user.name or 'Customer service')
        query.save()
        query.refresh_from_db()
        return Response(self.get_serializer(query).data)

    @action(detail=True, methods=['patch', 'delete'], url_path=r'replies/(?P<reply_id>[0-9a-fA-F-]{36})')
    def reply_item(self, request, pk=None, reply_id=None):
        """Edit or delete your own reply, only within the edit window."""
        query = self.get_object()
        reply = get_object_or_404(query.replies.all(), pk=reply_id)
        if reply.is_deleted:
            raise ValidationError({'detail': 'This message was already deleted.'})
        _check_can_change(reply.author_id, request.user, reply.created_at)
        if request.method == 'DELETE':
            reply.is_deleted = True
            reply.text = ''
            reply.save(update_fields=['is_deleted', 'text'])
        else:
            text = (request.data.get('text') or '').strip()
            if not text:
                raise ValidationError({'text': 'A message cannot be empty. Delete it instead.'})
            reply.text = text
            reply.edited_at = timezone.now()
            reply.save(update_fields=['text', 'edited_at'])
        query.refresh_from_db()
        return Response(self.get_serializer(query).data)

    @action(detail=True, methods=['patch'], url_path='message')
    def edit_message(self, request, pk=None):
        """The customer fixes the text of their own enquiry, only within the edit window."""
        query = self.get_object()
        _check_can_change(query.user_id, request.user, query.created_at)
        text = (request.data.get('message') or '').strip()
        if len(text) < 5:
            raise ValidationError({'message': 'Please write a little more about what you need.'})
        query.message = text
        query.message_edited_at = timezone.now()
        query.save(update_fields=['message', 'message_edited_at', 'updated_at'])
        return Response(self.get_serializer(query).data)

    @action(detail=False, methods=['get'], permission_classes=[IsAdminOrSupport])
    def summary(self, request):
        counts = dict(CustomerQuery.objects.values_list('status').annotate(c=Count('id')))
        return Response({'new': counts.get('new', 0), 'open': counts.get('open', 0), 'resolved': counts.get('resolved', 0)})


class MyPortalView(APIView):
    """What the logged-in person can open: used by the website to show the right button and badge."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        user = request.user
        if not user.is_authenticated:
            return Response({'kind': 'guest'})
        if is_store_admin(user):
            unread = DealerProfile.objects.aggregate(t=Sum('unread_for_staff'))['t'] or 0
            new_queries = CustomerQuery.objects.filter(status='new').count()
            return Response({'kind': 'admin', 'unread': unread, 'new_queries': new_queries})
        if is_sales(user):
            unread = DealerProfile.objects.filter(sales_person=user).aggregate(t=Sum('unread_for_staff'))['t'] or 0
            return Response({'kind': 'sales', 'unread': unread})
        if is_support(user):
            return Response({'kind': 'support', 'new_queries': CustomerQuery.objects.filter(status='new').count()})
        profile = dealer_profile_of(user)
        if profile:
            return Response({'kind': 'dealer', 'dealer_id': str(profile.id), 'unread': profile.unread_for_dealer,
                             'sales_person_name': profile.sales_person.name if profile.sales_person else None})
        return Response({'kind': 'customer'})
