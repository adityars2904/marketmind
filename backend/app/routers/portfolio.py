"""Portfolio endpoints"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.dependencies import get_db
from app.models.db import PortfolioSnapshot, User
from app.models.schemas import PortfolioSnapshotSchema, PortfolioSnapshotCreate

router = APIRouter(prefix="/portfolio", tags=["portfolio"])

@router.get("/", response_model=List[PortfolioSnapshotSchema])
async def get_portfolio(user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(PortfolioSnapshot).where(PortfolioSnapshot.user_id == user_id)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/", response_model=PortfolioSnapshotSchema)
async def create_snapshot(snapshot: PortfolioSnapshotCreate, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    if not result.scalar_one_or_none():
        db.add(User(id=user_id))
        await db.commit()

    db_snapshot = PortfolioSnapshot(**snapshot.model_dump(), user_id=user_id)
    db.add(db_snapshot)
    await db.commit()
    await db.refresh(db_snapshot)
    return db_snapshot
