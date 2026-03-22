from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User
from auth import get_current_user

router = APIRouter()


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "is_pro": current_user.is_pro,
        "created_at": current_user.created_at,
    }


@router.post("/upgrade")
async def upgrade_to_pro(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_pro:
        return {"is_pro": True, "message": "Already on Pro plan"}

    current_user.is_pro = True
    db.commit()
    db.refresh(current_user)
    return {"is_pro": True, "message": "Upgraded to Pro successfully"}
