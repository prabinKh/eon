from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register(r'team', views.TeamMemberViewSet, basename='dealer-team')
router.register(r'dealers', views.DealerViewSet, basename='dealers')
router.register(r'queries', views.CustomerQueryViewSet, basename='customer-queries')

urlpatterns = [
    path('me/', views.MyPortalView.as_view(), name='dealer-portal-me'),
    path('my-dealer/', views.MyDealerView.as_view(), name='my-dealer'),
    path('stock/', views.StockView.as_view(), name='dealer-stock'),
    path('dealers/<uuid:dealer_id>/messages/', views.DealerMessagesView.as_view(), name='dealer-messages'),
    path('dealers/<uuid:dealer_id>/messages/<uuid:message_id>/', views.DealerMessageDetailView.as_view(),
         name='dealer-message-detail'),
    path('dealers/<uuid:dealer_id>/read/', views.DealerReadView.as_view(), name='dealer-read'),
    path('files/<uuid:message_id>/<int:index>/', views.DealerFileView.as_view(), name='dealer-file'),
    path('', include(router.urls)),
]
