"""Watchlist endpoints"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.dependencies import get_db
from app.models.db import Watchlist, WatchlistItem, User
from app.models.schemas import WatchlistSchema, WatchlistCreate, WatchlistItemCreate

router = APIRouter(prefix="/watchlists", tags=["watchlists"])

@router.get("/", response_model=list[WatchlistSchema])
async def get_watchlists(user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(Watchlist).where(Watchlist.user_id == user_id).options(selectinload(Watchlist.items))
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/", response_model=WatchlistSchema)
async def create_watchlist(watchlist: WatchlistCreate, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    if not result.scalar_one_or_none():
        db.add(User(id=user_id))
        await db.commit()

    db_watchlist = Watchlist(name=watchlist.name, is_default=watchlist.is_default, user_id=user_id)
    db.add(db_watchlist)
    await db.commit()
    await db.refresh(db_watchlist)
    return db_watchlist

@router.post("/{watchlist_id}/items", response_model=WatchlistSchema)
async def add_item(watchlist_id: int, item: WatchlistItemCreate, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(Watchlist).where(Watchlist.id == watchlist_id, Watchlist.user_id == user_id).options(selectinload(Watchlist.items))
    result = await db.execute(stmt)
    watchlist = result.scalar_one_or_none()
    if not watchlist:
        raise HTTPException(status_code=404, detail="Watchlist not found")

    new_item = WatchlistItem(watchlist_id=watchlist.id, symbol=item.symbol, sort_order=item.sort_order)
    db.add(new_item)
    await db.commit()
    await db.refresh(watchlist)
    return watchlist

@router.delete("/{watchlist_id}/items/{item_id}", status_code=204)
async def remove_item(watchlist_id: int, item_id: int, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(Watchlist).where(Watchlist.id == watchlist_id, Watchlist.user_id == user_id)
    result = await db.execute(stmt)
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Watchlist not found")

    item_stmt = select(WatchlistItem).where(WatchlistItem.id == item_id, WatchlistItem.watchlist_id == watchlist_id)
    item_result = await db.execute(item_stmt)
    item = item_result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    await db.delete(item)
    await db.commit()

@router.delete("/{watchlist_id}", status_code=204)
async def delete_watchlist(watchlist_id: int, user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    stmt = select(Watchlist).where(Watchlist.id == watchlist_id, Watchlist.user_id == user_id)
    result = await db.execute(stmt)
    watchlist = result.scalar_one_or_none()
    if not watchlist:
        raise HTTPException(status_code=404, detail="Watchlist not found")

    await db.delete(watchlist)
    await db.commit()
