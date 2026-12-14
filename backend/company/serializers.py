from rest_framework import serializers
from .models import Company, CompanyGalleryImage, FooterSettings
from .theme import clean_site_style, clean_theme_palette
from efrontend.models import StoreLocation
from efrontend.serializers import ProductSerializer

class CompanyGalleryImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyGalleryImage
        fields = ['id', 'image', 'created_at']


class FooterSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = FooterSettings
        fields = '__all__'
        read_only_fields = ['id', 'company']


class StoreLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreLocation
        fields = '__all__'
        read_only_fields = ['id', 'company']


class CompanySerializer(serializers.ModelSerializer):
    gallery_images = CompanyGalleryImageSerializer(many=True, read_only=True)
    footer_settings = FooterSettingsSerializer(read_only=True)
    store_locations = StoreLocationSerializer(many=True, read_only=True)
    owner_name = serializers.CharField(source='owner.name', read_only=True, default='')
    owner_email = serializers.CharField(source='owner.email', read_only=True, default='')
    product_count = serializers.IntegerField(read_only=True)
    order_count = serializers.IntegerField(read_only=True)
    total_revenue = serializers.FloatField(read_only=True)
    uploaded_images = serializers.ListField(
        child=serializers.URLField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'slug', 'category', 'description', 'logo', 'banner',
            'email', 'phone', 'address', 'website', 'business_registration',
            'ip_address', 'domain_name',
            'theme_color', 'theme_color_secondary', 'theme_palette', 'site_style',
            'owner', 'owner_name', 'owner_email',
            'is_active', 'plan', 'created_at', 'updated_at',
            'gallery_images', 'uploaded_images',
            'footer_settings', 'store_locations',
            'product_count', 'order_count', 'total_revenue',
        ]
        read_only_fields = ['id', 'slug', 'owner', 'created_at', 'updated_at', 'product_count', 'order_count', 'total_revenue']

    def create(self, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        company = super().create(validated_data)
        for image_url in uploaded_images:
            CompanyGalleryImage.objects.create(company=company, image=image_url)
        # Create default footer settings
        FooterSettings.objects.create(company=company)
        return company

    def validate_site_style(self, value):
        try:
            return clean_site_style(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))

    def validate_theme_palette(self, value):
        try:
            return clean_theme_palette(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))

    @staticmethod
    def _sync_theme(validated_data, instance=None):
        """Keep theme_color/theme_color_secondary and the palette's primary/secondary in step."""
        if 'theme_palette' in validated_data:
            palette = validated_data['theme_palette']
            if palette.get('primary'):
                validated_data['theme_color'] = palette['primary']
            if palette.get('secondary'):
                validated_data['theme_color_secondary'] = palette['secondary']
        elif instance is not None and instance.theme_palette and (
            'theme_color' in validated_data or 'theme_color_secondary' in validated_data
        ):
            # Edited from the older Branding page: carry the new colors into the palette
            palette = dict(instance.theme_palette)
            if validated_data.get('theme_color'):
                palette['primary'] = validated_data['theme_color'].upper()
            if validated_data.get('theme_color_secondary'):
                palette['secondary'] = validated_data['theme_color_secondary'].upper()
            validated_data['theme_palette'] = palette
        return validated_data

    def update(self, instance, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        validated_data = self._sync_theme(validated_data, instance)
        company = super().update(instance, validated_data)
        for image_url in uploaded_images:
            CompanyGalleryImage.objects.create(company=company, image=image_url)
        return company


class CompanyPublicSerializer(serializers.ModelSerializer):
    """Minimal info for public storefront."""
    gallery_images = CompanyGalleryImageSerializer(many=True, read_only=True)
    footer_settings = FooterSettingsSerializer(read_only=True)
    store_locations = StoreLocationSerializer(many=True, read_only=True)

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'slug', 'category', 'description', 'logo', 'banner',
            'email', 'phone', 'address', 'website',
            'ip_address', 'domain_name',
            'theme_color', 'theme_color_secondary', 'theme_palette', 'site_style',
            'gallery_images', 'footer_settings', 'store_locations'
        ]
        read_only_fields = [
            'id', 'name', 'slug', 'category', 'description', 'logo', 'banner',
            'email', 'phone', 'address', 'website',
            'ip_address', 'domain_name',
            'theme_color', 'theme_color_secondary', 'theme_palette', 'site_style'
        ]
