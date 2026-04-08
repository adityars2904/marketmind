"""Alert endpoints"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.dependencies import get_db
from app.models.db import PriceAlert, User
from app.models.schemas import PriceAlertSchema, PriceAlertCreate

router = APIRouter(prefix="/alerts", tags=["alerts"])

@router.get("/", response_model=List[PriceAlertSchema])
async def get_alerts(user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(PriceAlert).where(PriceAlert.user_id == user_id)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/", response_model=PriceAlertSchema)
async def create_alert(alert: PriceAlertCreate, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    if not result.scalar_one_or_none():
        db.add(User(id=user_id))
        await db.commit()

    db_alert = PriceAlert(**alert.model_dump(), user_id=user_id)
    db.add(db_alert)
    await db.commit()
    await db.refresh(db_alert)
    return db_alert
