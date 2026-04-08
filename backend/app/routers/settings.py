"""GET & PATCH /api/v1/settings — user settings endpoint."""

from __future__ import annotations

import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.dependencies import get_db
from app.models.db import User
from app.models.schemas import UserSchema, UserSettingsUpdate

logger = logging.getLogger("marketmind.settings")
router = APIRouter()

@router.get("/settings", response_model=UserSchema)
async def get_settings(
    user_id: str = Query(..., description="The user ID to fetch settings for"),
    db: AsyncSession = Depends(get_db)
) -> UserSchema:
    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user:
        # Default user creation if not found
        user = User(id=user_id)
        db.add(user)
        try:
            await db.commit()
            await db.refresh(user)
        except Exception as e:
            await db.rollback()
            logger.error(f"Failed to create default user {user_id}: {e}")
            raise HTTPException(status_code=500, detail="Could not create user settings")
            
    return user

@router.patch("/settings", response_model=UserSchema)
async def patch_settings(
    updates: UserSettingsUpdate,
    user_id: str = Query(..., description="The user ID to update settings for"),
    db: AsyncSession = Depends(get_db)
) -> UserSchema:
    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="User settings not found. Please GET /settings first.")
        
    update_data = updates.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
        
    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to update user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update settings")
        
    return user
