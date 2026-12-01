from django.db.models import Q
from rest_framework import generics, permissions, filters, views, status
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import (
    Category, Brand, Product, Order, OrderItem, HeroSetting, 
    Wishlist, Review, StoreLocation, AIRecommendation, Collection, CompanySolution,
    SpecialOffer, HomePageContent
)
from eadmin.models import ServiceTicket, RepairProduct, ServiceCategory, ServiceBrand
from .serializers import (
    CategorySerializer, BrandSerializer, ProductSerializer, ProductListSerializer, OrderSerializer,
    HeroSettingSerializer, WishlistSerializer, ReviewSerializer,
    StoreLocationSerializer, AIRecommendationSerializer, CollectionSerializer,
    StoreRepairProductSerializer, StoreServiceTicketSerializer,
    StoreServiceCategorySerializer, StoreServiceBrandSerializer, CompanySolutionSerializer,
    SpecialOfferSerializer, HomePageContentSerializer
)


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = (permissions.AllowAny,)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        from company.models import Company
        from django.db.models import Count
        company_obj = Company.resolve_from_request(self.request)
        if company_obj:
            all_cats = list(Category.objects.filter(is_active=True, company=company_obj).order_by('order', 'name'))
            children_map = {}
            for c in all_cats:
                children_map.setdefault(c.parent_id, []).append(c)

            direct_counts = dict(
                Product.objects.filter(company=company_obj, is_active=True, category__isnull=False)
                .values('category_id')
                .annotate(c=Count('id'))
                .values_list('category_id', 'c')
            )

            rolled_up_counts = {}
            def get_rollup(cid, seen=None):
                if seen is None:
                    seen = set()
                if cid in seen:
                    return 0
                if cid in rolled_up_counts:
                    return rolled_up_counts[cid]
                seen.add(cid)
                total = direct_counts.get(cid, 0)
                for child in children_map.get(cid, []):
                    total += get_rollup(child.id, seen)
                rolled_up_counts[cid] = total
                return total

            for c in all_cats:
                get_rollup(c.id)

            context['children_map'] = children_map
            context['product_counts'] = rolled_up_counts

        return context

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        if not company_obj:
            return Category.objects.none()
        
        # Only show active categories
        qs = Category.objects.filter(is_active=True, company=company_obj).prefetch_related('brands', 'children')
        
        tree_mode = self.request.query_params.get('tree')
        root_only = self.request.query_params.get('root')
        if root_only in ('true', '1') or tree_mode in ('true', '1'):
            qs = qs.filter(parent__isnull=True)
            
        brand = self.request.query_params.get('brand')
        if brand:
            from django.db.models import Q
            qs = qs.filter(
                Q(brands__slug__iexact=brand) | Q(brands__name__iexact=brand) | Q(brand_list__icontains=brand)
            ).distinct()

        parent_slug = self.request.query_params.get('parent')
        if parent_slug:
            qs = qs.filter(parent__slug=parent_slug)

        return qs.order_by('order', 'name')


class CategoryDetailView(generics.RetrieveAPIView):
    serializer_class = CategorySerializer
    permission_classes = (permissions.AllowAny,)
    lookup_field = 'slug'

    def get_queryset(self):
        from company.models import Company
        qs = Category.objects.filter(is_active=True)
        company_obj = Company.resolve_from_request(self.request, fallback=False)

        user = getattr(self.request, 'user', None)
        is_admin_user = bool(
            user and getattr(user, 'is_authenticated', False) and (
                getattr(user, 'is_admin', False) or getattr(user, 'is_staff', False) or getattr(user, 'is_superuser', False) or getattr(user, 'role', None) in ('superadmin', 'company_admin', 'staff')
            )
        )

        if company_obj and not is_admin_user:
            qs = qs.filter(products__company=company_obj, products__is_active=True).distinct()
        return qs


class BrandListView(generics.ListCreateAPIView):
    serializer_class = BrandSerializer
    permission_classes = (permissions.AllowAny,)
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'created_at']

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        if not company_obj:
            return Brand.objects.none()
            
        queryset = Brand.objects.filter(is_active=True, company=company_obj)
        
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(categories__slug=category)
        return queryset.distinct()

    def perform_create(self, serializer):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        serializer.save(company=company)


class BrandDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    lookup_field = 'slug'

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]


class ProductListView(generics.ListAPIView):
    queryset = Product.objects.all().select_related('category', 'brand', 'company').defer(
        'detailed_specs', 'features', 'model_3d_frames', 'details', 'downloads', 'description'
    )
    serializer_class = ProductListSerializer
    permission_classes = (permissions.AllowAny,)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category__slug', 'is_new', 'is_best_seller', 'in_stock']
    search_fields = ['name', 'brand__name', 'brand_name', 'description']
    ordering_fields = ['price', 'created_at', 'rating']

    def list(self, request, *args, **kwargs):
        from django.core.cache import cache
        cache_key = f"prod_list_v2_{request.get_full_path()}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        if response.status_code == 200:
            cache.set(cache_key, response.data, 300)
        return response

    def get_serializer_context(self):
        context = super().get_serializer_context()
        try:
            from company.models import Company
            from django.core.cache import cache
            company_obj = Company.resolve_from_request(self.request)
            cache_key = f"cat_maps_{company_obj.id if company_obj else 'all'}"
            cached_maps = cache.get(cache_key)
            if cached_maps is not None:
                context['category_path_map'], context['category_hierarchy_map'] = cached_maps
            else:
                cat_qs = Category.objects.filter(company=company_obj).only('id', 'name', 'slug', 'parent_id') if company_obj else Category.objects.all().only('id', 'name', 'slug', 'parent_id')
                cats = {c.id: c for c in cat_qs}
                path_map = {}
                hierarchy_map = {}
                for cid, cat in cats.items():
                    curr = cat
                    chain = []
                    seen = set()
                    while curr and curr.id not in seen:
                        seen.add(curr.id)
                        chain.insert(0, curr)
                        curr = cats.get(curr.parent_id)
                    path_map[cid] = "/".join([c.slug for c in chain])
                    hierarchy_map[cid] = [
                        {"name": c.name, "slug": c.slug, "full_path": "/".join([x.slug for x in chain[:i+1]])}
                        for i, c in enumerate(chain)
                    ]
                cache.set(cache_key, (path_map, hierarchy_map), 600)
                context['category_path_map'] = path_map
                context['category_hierarchy_map'] = hierarchy_map
        except Exception:
            pass
        return context

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        if not company_obj:
            return Product.objects.none()
            
        queryset = super().get_queryset().filter(company=company_obj)
        
        # Hide products that are in 'end_stock' state (out of stock for > 1 day)
        # Unless user is an admin
        user = getattr(self.request, 'user', None)
        is_admin_user = bool(
            user and getattr(user, 'is_authenticated', False) and (
                getattr(user, 'is_admin', False) or getattr(user, 'is_staff', False) or getattr(user, 'is_superuser', False) or getattr(user, 'role', None) in ('superadmin', 'company_admin', 'staff')
            )
        )
        if not is_admin_user:
            from django.utils import timezone
            from datetime import timedelta
            one_day_ago = timezone.now() - timedelta(days=1)
            
            # Hide if is_end_stock is True OR if it has been out of stock for more than 1 day
            queryset = queryset.filter(
                is_active=True
            ).exclude(
                Q(is_end_stock=True) | 
                Q(out_of_stock_since__lt=one_day_ago, stock__lte=0)
            )

        category = self.request.query_params.get('category')
        category_path = self.request.query_params.get('category_path')
        target_cat = None

        if category_path:
            leaf_slug = category_path.strip('/').split('/')[-1]
            target_cat = Category.objects.filter(slug=leaf_slug, company=company_obj).first()
            if not target_cat:
                target_cat = Category.objects.filter(slug=leaf_slug).first()
        elif category:
            target_cat = Category.objects.filter(slug=category, company=company_obj).first()
            if not target_cat:
                target_cat = Category.objects.filter(slug=category).first()

        if target_cat:
            descendants = target_cat.get_descendants(include_self=True)
            queryset = queryset.filter(category__in=descendants)

        type_param = self.request.query_params.get('type')
        if type_param:
            queryset = queryset.filter(type__iexact=type_param)

        brand_param = self.request.query_params.get('brand')
        if brand_param:
            import uuid
            brand_q = (
                Q(brand__slug__iexact=brand_param) |
                Q(brand__name__iexact=brand_param) |
                Q(brand_name__iexact=brand_param)
            )
            try:
                val = uuid.UUID(str(brand_param))
                brand_q |= Q(brand__id=val)
            except (ValueError, TypeError):
                pass
            queryset = queryset.filter(brand_q)

        featured_param = self.request.query_params.get('featured') or self.request.query_params.get('is_featured')
        if featured_param and featured_param.lower() in ('true', '1'):
            featured_qs = queryset.filter(Q(is_popular=True) | Q(is_best_seller=True) | Q(is_new=True) | Q(is_offer=True) | Q(discount__gt=0))
            if featured_qs.exists():
                queryset = featured_qs

        is_popular = self.request.query_params.get('is_popular')
        if is_popular and is_popular.lower() in ('true', '1'):
            queryset = queryset.filter(is_popular=True)

        is_best_seller = self.request.query_params.get('is_best_seller')
        if is_best_seller and is_best_seller.lower() in ('true', '1'):
            queryset = queryset.filter(is_best_seller=True)

        is_new = self.request.query_params.get('is_new')
        if is_new and is_new.lower() in ('true', '1'):
            queryset = queryset.filter(is_new=True)

        is_offer = self.request.query_params.get('is_offer')
        if is_offer and is_offer.lower() in ('true', '1'):
            queryset = queryset.filter(is_offer=True)

        ordering = self.request.query_params.get('ordering')
        if ordering:
            queryset = queryset.order_by(ordering)

        limit = self.request.query_params.get('limit')
        if limit:
            try:
                queryset = queryset[:int(limit)]
            except (ValueError, TypeError):
                pass

        return queryset


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductSerializer
    permission_classes = (permissions.AllowAny,)
    lookup_field = 'slug'

    def get_queryset(self):
        from company.models import Company
        from django.utils import timezone
        from datetime import timedelta
        
        user = getattr(self.request, 'user', None)
        is_admin_user = bool(
            user and getattr(user, 'is_authenticated', False) and (
                getattr(user, 'is_admin', False) or getattr(user, 'is_staff', False) or getattr(user, 'is_superuser', False) or getattr(user, 'role', None) in ('superadmin', 'company_admin', 'staff')
            )
        )
        
        qs = Product.objects.all()
        if not is_admin_user:
            one_day_ago = timezone.now() - timedelta(days=1)
            qs = qs.filter(is_active=True).exclude(
                Q(is_end_stock=True) | 
                Q(out_of_stock_since__lt=one_day_ago, stock__lte=0)
            )
        return qs

    def get_object(self):
        queryset = self.get_queryset()
        lookup = self.kwargs.get(self.lookup_field)
        obj = queryset.filter(slug=lookup).first()
        if not obj:
            try:
                import uuid
                val = uuid.UUID(str(lookup))
                obj = queryset.filter(id=val).first()
            except (ValueError, TypeError):
                pass
        if not obj:
            obj = queryset.filter(slug__endswith=lookup).first()
        if not obj:
            obj = queryset.filter(name__icontains=lookup).first()
        if not obj:
            from rest_framework.exceptions import NotFound
            raise NotFound(f"Product '{lookup}' not found.")
        self.check_object_permissions(self.request, obj)
        return obj


class HeroSettingView(generics.ListAPIView):
    serializer_class = HeroSettingSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        qs = HeroSetting.objects.filter(is_active=True)
        if company_obj:
            qs = qs.filter(company=company_obj)
        return qs.order_by('order', 'created_at')


class SpecialOfferListView(generics.ListAPIView):
    serializer_class = SpecialOfferSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        qs = SpecialOffer.objects.filter(is_active=True)
        if company_obj:
            qs = qs.filter(Q(company=company_obj) | Q(company__isnull=True))
        # Rule: if nothing image add it dont show the offer
        qs = qs.exclude(image__isnull=True).exclude(image__exact='').exclude(image__exact='/')
        return qs.order_by('order', '-created_at')



class OrderCreateView(views.APIView):
    """
    Accept frontend order format:
    {
      uid, items: [{productId, name, price, quantity, image, features}],
      totalAmount, subtotal, tax, discount,
      shippingAddress: {address, city, phone, country},
      customerName, customerEmail, status, paymentStatus, paymentMethod,
      source, orderId, customerType
    }
    """
    permission_classes = (permissions.AllowAny,)

    PAYMENT_STATUS_ALIASES = {
        'unpaid': 'pending',
        'paid': 'completed',
        'complete': 'completed',
        'completed': 'completed',
    }

    PAYMENT_METHOD_ALIASES = {
        'cash': 'cod',
        'cash on delivery': 'cod',
        'cod': 'cod',
    }

    def _normalize_payment_status(self, value):
        valid = {c[0] for c in Order.PAYMENT_CHOICES}
        raw = str(value or 'pending').lower().strip()
        mapped = self.PAYMENT_STATUS_ALIASES.get(raw, raw)
        return mapped if mapped in valid else 'pending'

    def _normalize_payment_method(self, value):
        valid = {c[0] for c in Order.PAYMENT_METHOD_CHOICES}
        raw = str(value or 'cod').lower().strip()
        mapped = self.PAYMENT_METHOD_ALIASES.get(raw, raw)
        return mapped if mapped in valid else 'cod'

    def _normalize_features(self, value):
        if value is None:
            return {}
        if isinstance(value, dict):
            return value
        if isinstance(value, list):
            return {'items': value}
        return {}

    def _resolve_user(self, request, data):
        if request.user.is_authenticated:
            return request.user
        from django.contrib.auth import get_user_model
        User = get_user_model()
        uid_param = data.get('uid')
        if uid_param:
            user = User.objects.filter(id=uid_param).first()
            if user:
                return user
        email = (data.get('customerEmail') or '').strip().lower()
        if email:
            return User.objects.filter(email=email).first()
        return None

    def _find_product(self, product_id, company=None):
        if not product_id:
            return None
        qs = Product.objects.filter(Q(id=product_id) | Q(slug=product_id))
        if company:
            qs = qs.filter(company=company)
        return qs.select_related('company').first()

    def post(self, request):
        from django.db import transaction
        from company.models import Company
        import uuid

        try:
            data = request.data
            shipping = data.get('shippingAddress') or data.get('shipping') or {}
            items = data.get('items') or []
            if not items:
                return Response({'error': 'Order items are required'}, status=status.HTTP_400_BAD_REQUEST)

            user = self._resolve_user(request, data)
            tenant_company = Company.resolve_from_request(request, fallback=False)

            if user and tenant_company and user.company_id:
                if user.company_id != tenant_company.id and user.role not in ('superadmin',) and not user.is_superuser:
                    from urllib.parse import urlparse
                    from django.conf import settings
                    
                    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
                    parsed = urlparse(frontend_url)
                    hostname = parsed.hostname or ''
                    scheme = parsed.scheme or 'http'
                    port = f':{parsed.port}' if parsed.port else ''

                    is_ip = hostname.replace('.', '').isdigit()
                    
                    if is_ip:
                        url = f"{scheme}://{hostname}{port}/?company={user.company.slug}"
                    else:
                        url = f"{scheme}://{user.company.slug}.{hostname}{port}"

                    return Response(
                        {
                            'error': (
                                f'Your account is registered with {user.company.name}. '
                                f'Please shop and checkout at {url}'
                            )
                        },
                        status=status.HTTP_403_FORBIDDEN,
                    )

            payment_status = self._normalize_payment_status(data.get('paymentStatus'))
            payment_method = self._normalize_payment_method(data.get('paymentMethod'))
            order_status = data.get('status', 'new')
            if order_status not in {c[0] for c in Order.STATUS_CHOICES}:
                order_status = 'new'

            uid = uuid.uuid4().hex[:30]
            company_items_map = {}

            # Batch fetch products
            product_ids = [item.get('productId') or item.get('product_id') for item in items]
            products = Product.objects.filter(Q(id__in=product_ids) | Q(slug__in=product_ids)).select_related('company')
            product_map = {str(p.id): p for p in products}
            product_map.update({str(p.slug): p for p in products})

            for item in items:
                product_id = str(item.get('productId') or item.get('product_id'))
                product = product_map.get(product_id)
                company = product.company if product and product.company else None

                if not company and tenant_company:
                    product = self._find_product(product_id, company=tenant_company) or product
                    company = tenant_company

                if not company and user and getattr(user, 'company', None):
                    company = user.company
                    if product_id and not product:
                        product = self._find_product(product_id, company=company)

                if not company:
                    return Response(
                        {
                            'error': (
                                f'Could not determine store for product "{product_id}". '
                                'Please add items from a valid store listing.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                item['_product'] = product
                company_id = company.id
                if company_id not in company_items_map:
                    company_items_map[company_id] = {
                        'company': company,
                        'items': [],
                        'subtotal': 0,
                    }

                company_items_map[company_id]['items'].append(item)
                company_items_map[company_id]['subtotal'] += float(item.get('price', 0)) * int(item.get('quantity', 1))

            created_orders = []
            base_order_id = (data.get('orderId') or '').strip() or None

            with transaction.atomic():
                for idx, group in enumerate(company_items_map.values()):
                    subtotal = group['subtotal']
                    
                    # Generate a unique order_id if not provided
                    cur_order_id = base_order_id
                    if not cur_order_id:
                        from datetime import datetime
                        import random
                        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
                        cur_order_id = f'ORD{timestamp}{random.randint(1000, 9999)}'
                    
                    if len(company_items_map) > 1:
                        cur_order_id = f"{cur_order_id}-{idx + 1}"
                        order_uid = f"{uid}-{idx + 1}"
                    else:
                        order_uid = uid

                    order = Order.objects.create(
                        user=user,
                        company=group['company'],
                        uid=order_uid,
                        order_id=cur_order_id,
                        email=(data.get('customerEmail') or (user.email if user else '')).strip(),
                        full_name=data.get('customerName') or (user.name if user else 'Customer'),
                        address=shipping.get('address', ''),
                        city=shipping.get('city', ''),
                        country=shipping.get('country', 'Nepal'),
                        phone=shipping.get('phone', ''),
                        subtotal=subtotal,
                        tax=float(data.get('tax') or 0),
                        discount=float(data.get('discount') or 0),
                        total_amount=subtotal + float(data.get('tax') or 0) - float(data.get('discount') or 0),
                        status=order_status,
                        payment_status=payment_status,
                        payment_method=payment_method,
                        source=data.get('source') or 'store',
                        customer_type=data.get('customerType') or 'registered',
                    )
                    created_orders.append(order)

                    for line in group['items']:
                        product = line.get('_product')
                        line_image = line.get('image') or (product.image if product else '') or ''
                        OrderItem.objects.create(
                            order=order,
                            product=product,
                            product_id_str=str(product.id) if product else str(line.get('productId', '')),
                            name=line.get('name') or (product.name if product else 'Product'),
                            image=line_image,
                            features=self._normalize_features(line.get('features')),
                            quantity=int(line.get('quantity', 1)),
                            price=float(line.get('price', 0)),
                        )
                        
                        # Decrement stock if status is process_conform
                        if order_status == 'process_conform' and product:
                            product.stock -= int(line.get('quantity', 1))
                            product.save()

            if not created_orders:
                return Response({'error': 'No orders were created.'}, status=status.HTTP_400_BAD_REQUEST)

            return Response(OrderSerializer(created_orders[0]).data, status=status.HTTP_201_CREATED)

        except Exception as exc:
            import logging
            logging.getLogger(__name__).exception('Order creation failed')
            return Response(
                {'error': 'Failed to create order.', 'detail': str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class OrderTrackView(generics.RetrieveAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    permission_classes = (permissions.AllowAny,)

    def get_object(self):
        pk = self.kwargs.get('id')
        try:
            return Order.objects.get(id=pk)
        except Order.DoesNotExist:
            return Order.objects.get(order_id=pk)


class MyOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).order_by('-created_at')


class WishlistViewSet(views.APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        from company.models import Company
        company = Company.resolve_from_request(request)
        wishlist = Wishlist.objects.filter(user=request.user)
        if company:
            wishlist = wishlist.filter(company=company)
        serializer = WishlistSerializer(wishlist, many=True)
        return Response(serializer.data)

    def post(self, request):
        from company.models import Company
        company = Company.resolve_from_request(request)
        product_id = request.data.get('product_id')
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        wishlist_item, created = Wishlist.objects.get_or_create(
            user=request.user, 
            product=product,
            company=company or product.company
        )
        if not created:
            wishlist_item.delete()
            return Response({'status': 'removed'})
        return Response({'status': 'added'})


class ReviewViewSet(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request, product_id):
        reviews = Review.objects.filter(product_id=product_id)
        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data)

    def post(self, request, product_id):
        from company.models import Company
        if not request.user.is_authenticated:
            return Response({'error': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        
        company = Company.resolve_from_request(request)
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product not found'}, status=404)

        data = request.data.copy()
        data['product'] = product_id
        data['user'] = request.user.id
        
        serializer = ReviewSerializer(data=data)
        if serializer.is_valid():
            serializer.save(company=company or product.company)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StoreLocationView(generics.ListAPIView):
    serializer_class = StoreLocationSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        if not company_obj:
            return StoreLocation.objects.none()
        return StoreLocation.objects.filter(company=company_obj)


class AIRecommendationView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        from company.models import Company
        company = Company.resolve_from_request(request)
        if not company:
            return Response({'error': 'Company context is required.'}, status=400)
            
        query = request.data.get('query', '')
        
        products_qs = Product.objects.filter(company=company)
        products = products_qs[:20]
        product_list = [{'name': p.name, 'brand': p.brand_name or str(p.brand), 'price': float(p.price), 'category': p.category.name if p.category else 'Misc'} for p in products]
        
        rec = AIRecommendation.objects.create(
            user=request.user if request.user.is_authenticated else None,
            company=company,
            query=query,
            recommendations=product_list[:5],
            reasoning=f'Found {len(product_list)} matching products for your query.'
        )
        from .serializers import AIRecommendationSerializer
        return Response(AIRecommendationSerializer(rec).data)


class CurrentCompanyView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        from company.models import Company
        from company.serializers import CompanyPublicSerializer
        company = Company.resolve_from_request(request)
        if company:
            return Response(CompanyPublicSerializer(company).data)
        return Response({'detail': 'No company active'}, status=status.HTTP_404_NOT_FOUND)


class CollectionListView(generics.ListAPIView):
    serializer_class = CollectionSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company_obj = Company.resolve_from_request(self.request)
        if not company_obj:
            return Collection.objects.none()
        return Collection.objects.filter(is_active=True, company=company_obj).order_by('name')


class ServiceCategoryListView(generics.ListAPIView):
    serializer_class = StoreServiceCategorySerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        if not company:
            return ServiceCategory.objects.none()
        return ServiceCategory.objects.filter(is_active=True, company=company).prefetch_related('brands')


class ServiceCategoryDetailView(generics.RetrieveAPIView):
    serializer_class = StoreServiceCategorySerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        if not company:
            return ServiceCategory.objects.none()
        return ServiceCategory.objects.filter(is_active=True, company=company).prefetch_related('brands')


class RepairProductListView(generics.ListAPIView):
    serializer_class = StoreRepairProductSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        if not company:
            return RepairProduct.objects.none()
        return RepairProduct.objects.filter(status='active', company=company).prefetch_related('brands', 'issues')


class RepairProductDetailView(generics.RetrieveAPIView):
    serializer_class = StoreRepairProductSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        if not company:
            return RepairProduct.objects.none()
        return RepairProduct.objects.filter(status='active', company=company).prefetch_related('brands', 'issues')


class ServiceTicketCreateView(generics.CreateAPIView):
    serializer_class = StoreServiceTicketSerializer
    permission_classes = (permissions.AllowAny,)


class MyServiceTicketsView(generics.ListAPIView):
    serializer_class = StoreServiceTicketSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return ServiceTicket.objects.filter(user=self.request.user)


class TicketTrackView(generics.RetrieveAPIView):
    serializer_class = StoreServiceTicketSerializer
    permission_classes = (permissions.AllowAny,)
    lookup_field = 'ticket_id'

    def get_queryset(self):
        return ServiceTicket.objects.all()


class CompanySolutionListView(generics.ListAPIView):
    serializer_class = CompanySolutionSerializer
    permission_classes = (permissions.AllowAny,)

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        qs = CompanySolution.objects.filter(is_active=True)
        if company:
            qs = qs.filter(Q(company=company) | Q(company__isnull=True))
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category__iexact=category)
        return qs.order_by('order', '-created_at')


class CompanySolutionDetailView(generics.RetrieveAPIView):
    serializer_class = CompanySolutionSerializer
    permission_classes = (permissions.AllowAny,)
    lookup_field = 'slug'

    def get_queryset(self):
        from company.models import Company
        company = Company.resolve_from_request(self.request)
        qs = CompanySolution.objects.filter(is_active=True)
        if company:
            qs = qs.filter(Q(company=company) | Q(company__isnull=True))
        return qs


DEFAULT_SERVICE_NAV_HERO = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1800&q=85"

DEFAULT_SERVICE_NAV_PAGES_SEED = [
    {
        "id": "value-added-distribution",
        "title": "Value Added Distribution",
        "slug": "value-added-distribution",
        "hero_image": DEFAULT_SERVICE_NAV_HERO,
        "breadcrumb_parent": "Our Expertise",
        "overview_heading": "",
        "overview_intro": "",
        "overview_continuation": "",
        "detail_sections": [
            {
                "heading": "Distribution",
                "description": "EON Technology connects over 500 channel partners across Nepal spanning IT Hardware, Surveillance, Networking, Gaming, and Enterprise Systems. Our nationwide partner ecosystem supports commercial dealers, system integrators, and government deployments with direct manufacturer-authorized distribution.",
                "image": "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
            },
            {
                "heading": "Retail and Online",
                "description": "EON Technology empowers both nationwide offline retail showrooms and modern B2B/D2C e-commerce platforms across Nepal. Partners and business buyers receive authentic serial-traceable IT hardware, transparent MRP pricing, and priority stock availability across key technology hubs.",
                "image": "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&q=80",
                "cta_text": "View Details",
                "cta_link": "/category/all",
            },
            {
                "heading": "Logistic and Supply Chain",
                "description": "EON Technology manages complete customs import, bonded warehousing, inventory allocation, and nation-wide dispatch across all 7 provinces — delivering fast order fulfillment backed by dedicated channel account managers and real-time shipment coordination.",
                "image": "https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=900&q=80",
            },
            {
                "heading": "EON IT Warranty & Repair Service",
                "description": "Our Authorized Service Center at Ganabahal, Kathmandu delivers certified component-level repairs, BGA rework, direct manufacturer RMA fulfillment, and original spare-part replacements for monitors, surveillance recorders, cameras, networking hardware, and peripherals.",
                "image": "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
            },
            {
                "heading": "Consulting, Installation & Maintenance Service",
                "description": "From pre-sales BOM sizing and enterprise surveillance architecture to on-site installation, fiber splicing, and annual SLA maintenance contracts, EON Technology's engineering team keeps your mission-critical IT infrastructure running at peak performance.",
                "image": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
            },
        ],
    },
    {
        "id": "managed-service-and-support",
        "title": "Managed Service And Support",
        "slug": "managed-service-and-support",
        "hero_image": DEFAULT_SERVICE_NAV_HERO,
        "breadcrumb_parent": "Our Expertise",
        "overview_heading": "Overview",
        "overview_intro": "EON Technology's Managed Service & Support team delivers proactive SLA monitoring, on-site preventative hardware maintenance, firmware lifecycle upgrades, and priority spares replacement across enterprise IT and security deployments.",
        "overview_continuation": "",
        "detail_sections": [
            {
                "heading": "24/7 Infrastructure Support & Diagnostics",
                "description": "Certified engineers troubleshoot multi-site NVR/XVR clusters, managed PoE switches, servers, and commercial workstation rollouts with strict turnaround SLAs.",
                "image": "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80",
            },
            {
                "heading": "Structured Cabling & Commissioning",
                "description": "Complete physical deployment support including rack assembly, Cat6/fiber termination, power budgeting, and hand-over documentation.",
                "image": "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80",
            },
        ],
    },
    {
        "id": "channel-campaigns-and-offers",
        "title": "Channel Campaigns & Offers",
        "slug": "channel-campaigns-and-offers",
        "hero_image": DEFAULT_SERVICE_NAV_HERO,
        "breadcrumb_parent": "Our Expertise",
        "overview_heading": "Overview",
        "overview_intro": "Quarterly dealer incentive programs, volume tier rebates, launch bundles, and co-branded festive campaigns engineered to accelerate partner sell-through across Nepal.",
        "overview_continuation": "",
        "detail_sections": [
            {
                "heading": "Seasonal Partner Schemes & Bundles",
                "description": "Exclusive multi-brand distributor bundles across Dahua, CP Plus, Intex, Ant Esports, and Bestor maximizing margin potential for registered dealers.",
                "image": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80",
            },
        ],
    },
    {
        "id": "enterprise-b2b-marketing-services",
        "title": "Enterprise B2B Marketing Services",
        "slug": "enterprise-b2b-marketing-services",
        "hero_image": DEFAULT_SERVICE_NAV_HERO,
        "breadcrumb_parent": "Our Expertise",
        "overview_heading": "Overview",
        "overview_intro": "Joint go-to-market demand generation, technical workshops, dealer roadshows, and solution enablement kits helping global brands scale across Nepal.",
        "overview_continuation": "",
        "detail_sections": [
            {
                "heading": "Partner Roadshows & Product Enablement",
                "description": "City-wide channel training seminars, live product demo stations, and co-marketing collateral tailored for Nepal's regional IT markets.",
                "image": "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
            },
        ],
    },
    {
        "id": "warranty-and-rma-financing",
        "title": "Warranty & RMA Financing",
        "slug": "warranty-and-rma-financing",
        "hero_image": DEFAULT_SERVICE_NAV_HERO,
        "breadcrumb_parent": "Our Expertise",
        "overview_heading": "Overview",
        "overview_intro": "Transparent serial-tracked official warranty verification, rapid DOA exchanges, and structured B2B partner procurement terms supporting long-term channel growth.",
        "overview_continuation": "",
        "detail_sections": [
            {
                "heading": "Direct Manufacturer Warranty Assurance",
                "description": "Every serialized unit distributed by EON Technology carries verified manufacturer warranty and streamlined local RMA swap pathways.",
                "image": "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
            },
        ],
    },
]


class HomePageContentView(views.APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        from company.models import Company
        company = Company.resolve_from_request(request)
        if not company:
            company = Company.objects.first()

        content, created = HomePageContent.objects.get_or_create(company=company)
        
        # Populate initial default items if newly created or missing
        changed = False
        if not content.about_features:
            content.about_features = [
                {"title": "100% Genuine Guaranteed", "desc": "Official manufacturer warranties and direct distribution"},
                {"title": "Authorized Service Center", "desc": "Certified technicians, original spare parts, and fast turnaround"}
            ]
            changed = True
        if created and not content.why_items:
            content.why_items = [
                {"title": "Official Brand Warranties", "desc": "100% genuine hardware with verified manufacturer backing and direct RMA pathways.", "tag": "Authorized", "icon": "ShieldCheck"},
                {"title": "Scalable Infrastructure", "desc": "Turnkey enterprise servers, SAN storage, optical networking, and 4K surveillance.", "tag": "Enterprise", "icon": "Cpu"},
                {"title": "Certified Component RMA Center", "desc": "Official in-house component maintenance facility ensuring minimum downtime.", "tag": "Service Hub", "icon": "Wrench"},
                {"title": "Dedicated B2B Channel Support", "desc": "Pre-sales engineering consultations, solution architecture, and prompt quotation.", "tag": "Partner First", "icon": "Users"}
            ]
            changed = True
        if created and not content.services_items:
            content.services_items = [
                {"title": "Component-Level Micro Repair", "desc": "Precision BGA chip rework, motherboard capacitor diagnostics, and power rail restoration.", "turnaround": "24-48h Priority", "icon": "Wrench"},
                {"title": "Enterprise Surveillance SLA", "desc": "On-site NVR/XVR maintenance, camera calibration, optical cleaning, and firmware compliance.", "turnaround": "Same-Day Dispatch", "icon": "ShieldCheck"},
                {"title": "Structured Cabling & Fiber Splicing", "desc": "OTDR testing, core-alignment fusion splicing, and structured rack cabling certification.", "turnaround": "Scheduled Deployment", "icon": "Network"},
                {"title": "Official Warranty & RMA Processing", "desc": "Direct manufacturer RMA claim fulfillment, instant DOA replacements, and status tracking.", "turnaround": "Rapid Exchange", "icon": "CheckCircle2"}
            ]
            changed = True
        if created and not content.services_nav_pages:
            content.services_nav_pages = DEFAULT_SERVICE_NAV_PAGES_SEED
            changed = True
        if created and not content.corporate_nav_pages:
            from .corporate_defaults import DEFAULT_CORPORATE_NAV_PAGES_SEED
            content.corporate_nav_pages = DEFAULT_CORPORATE_NAV_PAGES_SEED
            changed = True
        if not content.counters:
            content.counters = [
                {"value": "18", "suffix": "+", "label": "Years Channel Leadership", "desc": "Dedicated B2B tech distribution in Nepal"},
                {"value": "500", "suffix": "+", "label": "Active Dealer Network", "desc": "Trusted partners across all provinces"},
                {"value": "4300", "suffix": "+", "label": "Genuine SKU Catalog", "desc": "IT, security, networking and audio"},
                {"value": "99.8", "suffix": "%", "label": "SLA Turnaround Rate", "desc": "Fast RMA fulfillment and support"}
            ]
            changed = True
        if changed:
            content.save()

        serializer = HomePageContentSerializer(content)
        return Response(serializer.data)


