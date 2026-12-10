from django.contrib import admin

from .models import CustomerQuery, DealerMessage, DealerProfile, QueryReply


@admin.register(DealerProfile)
class DealerProfileAdmin(admin.ModelAdmin):
    list_display = ('business_name', 'user', 'sales_person', 'is_active', 'last_message_at')
    list_filter = ('is_active', 'sales_person')
    search_fields = ('business_name', 'user__email', 'user__name', 'phone')


@admin.register(DealerMessage)
class DealerMessageAdmin(admin.ModelAdmin):
    list_display = ('dealer', 'sender_name', 'sender_role', 'created_at')
    list_filter = ('sender_role',)


class QueryReplyInline(admin.TabularInline):
    model = QueryReply
    extra = 0


@admin.register(CustomerQuery)
class CustomerQueryAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'enquiry_type', 'subject', 'status', 'created_at')
    list_filter = ('status', 'enquiry_type')
    search_fields = ('name', 'email', 'subject', 'message')
    inlines = [QueryReplyInline]
