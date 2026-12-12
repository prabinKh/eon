"""
Dealer network and customer enquiries.

- A dealer (user with role "dealer") is assigned to one sales person (role "sales").
  Dealer and sales person talk in a private thread (DealerMessage) that the main admin can also see.
- Visitors and customers send enquiries (CustomerQuery); customer-service staff (role "support")
  and admins answer them (QueryReply).
"""
import uuid

from django.conf import settings
from django.db import models


class DealerProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey('company.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='dealers')
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='dealer_profile')
    business_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=500, blank=True)
    notes = models.TextField(blank=True)
    sales_person = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='assigned_dealers', limit_choices_to={'role': 'sales'},
    )
    is_active = models.BooleanField(default=True)

    # Conversation summary (kept on the profile so lists need no extra queries)
    last_message = models.CharField(max_length=255, blank=True)
    last_message_at = models.DateTimeField(null=True, blank=True, db_index=True)
    unread_for_dealer = models.PositiveIntegerField(default=0)
    unread_for_staff = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_message_at', 'business_name']
        indexes = [models.Index(fields=['sales_person', 'is_active'])]

    def __str__(self):
        return self.business_name


class DealerMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dealer = models.ForeignKey(DealerProfile, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='dealer_messages')
    sender_name = models.CharField(max_length=150, blank=True)
    sender_role = models.CharField(max_length=20, blank=True)  # dealer / sales / admin
    text = models.TextField(blank=True)
    # [{"name": "...", "size": 123, "content_type": "...", "path": "<private storage path>"}]
    attachments = models.JSONField(default=list, blank=True)
    # A product shared into the chat (shown as a product card)
    product = models.ForeignKey('efrontend.Product', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    # WhatsApp-style reply, edit and delete (edit/delete only for the sender, for a short time)
    reply_to = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    edited_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['dealer', 'created_at'])]


class CustomerQuery(models.Model):
    STATUS_CHOICES = [('new', 'New'), ('open', 'In progress'), ('resolved', 'Resolved')]
    ENQUIRY_TYPES = [
        ('distributorship', 'Distributorship Inquiry For Nepal'),
        ('product', 'Product Inquiry'),
        ('service', 'Service Inquiry'),
        ('corporate_sales', 'Corporate Sales'),
        ('dealership', 'Dealership Inquiry'),
        ('enterprise_sales', 'Enterprise Sales'),
        ('customer_sales', 'Customer Sales'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey('company.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='customer_queries')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='queries')
    name = models.CharField(max_length=150)
    email = models.EmailField(db_index=True)
    phone = models.CharField(max_length=30, blank=True)
    enquiry_type = models.CharField(max_length=30, choices=ENQUIRY_TYPES, blank=True, db_index=True)
    subject = models.CharField(max_length=255, blank=True)
    message = models.TextField()
    product_name = models.CharField(max_length=255, blank=True)
    # The product the enquiry is about (shown as a product card)
    product = models.ForeignKey('efrontend.Product', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    page_url = models.CharField(max_length=500, blank=True)
    message_edited_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new', db_index=True)
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_queries')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'customer queries'

    def __str__(self):
        return f"{self.name}: {self.subject or self.message[:40]}"


class QueryReply(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    query = models.ForeignKey(CustomerQuery, on_delete=models.CASCADE, related_name='replies')
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    author_name = models.CharField(max_length=150, blank=True)
    from_customer = models.BooleanField(default=False)
    text = models.TextField()
    # WhatsApp-style reply (to another reply, or to the enquiry message itself), edit and delete
    reply_to = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    quotes_enquiry = models.BooleanField(default=False)
    edited_at = models.DateTimeField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
