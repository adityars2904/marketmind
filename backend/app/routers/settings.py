"""GET & PATCH /api/v1/settings — user settings endpoint."""

from __future__ import annotations

import logging

from fastapi import APIRouter

from app.models.schemas import UserSettings, UserSettingsUpdate

logger = logging.getLogger("marketmind.settings")
router = APIRouter()

# In-memory store (production would use DB per-user)
_current_settings = UserSettings()


@router.get("/settings", response_model=UserSettings)
async def get_settings() -> UserSettings:
    return _current_settings


@router.patch("/settings", response_model=UserSettings)
async def patch_settings(updates: UserSettingsUpdate) -> UserSettings:
    global _current_settings
    update_data = updates.model_dump(exclude_unset=True)
    merged = _current_settings.model_copy(update=update_data)
    _current_settings = merged
    return _current_settings
