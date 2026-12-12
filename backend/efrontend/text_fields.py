"""
Long text (model TextFields: descriptions, details, page content…) is stored as typed.

DRF trims spaces, tabs and line breaks from both ends of every text value by default,
so an indented first line or a paragraph that starts with a tab lost its indent.
For TextFields we keep the start exactly and only drop whitespace at the very end.
"""
from django.db import models
from rest_framework import serializers


class TypedTextField(serializers.CharField):
    def __init__(self, **kwargs):
        kwargs['trim_whitespace'] = False
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        value = value.replace('\r\n', '\n').replace('\r', '\n')
        # drop blank lines before the text and whitespace after it; keep everything in between
        lines = value.split('\n')
        while lines and not lines[0].strip():
            lines.pop(0)
        return '\n'.join(lines).rstrip()


def install():
    """Make every ModelSerializer use TypedTextField for model TextFields."""
    if getattr(serializers.ModelSerializer, '_typed_text_installed', False):
        return
    original = serializers.ModelSerializer.build_standard_field

    def build_standard_field(self, field_name, model_field):
        field_class, field_kwargs = original(self, field_name, model_field)
        if isinstance(model_field, models.TextField) and field_class is serializers.CharField:
            field_class = TypedTextField
            field_kwargs.pop('trim_whitespace', None)
        return field_class, field_kwargs

    serializers.ModelSerializer.build_standard_field = build_standard_field
    serializers.ModelSerializer._typed_text_installed = True
