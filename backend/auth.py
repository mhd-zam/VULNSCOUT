from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from database import get_db
from models import User
from config import settings
import httpx

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
    db: Session = Depends(get_db)
) -> User:
    token = credentials.credentials

    try:
        # Verify with Supabase if configured
        if settings.SUPABASE_URL and settings.SUPABASE_ANON_KEY:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{settings.SUPABASE_URL}/auth/v1/user",
                    headers={
                        "Authorization": f"Bearer {token}",
                        "apikey": settings.SUPABASE_ANON_KEY,
                    }
                )
                if response.status_code != 200:
                    raise HTTPException(status_code=401, detail="Invalid token")

                user_data = response.json()
                supabase_id = user_data.get("id")
                email = user_data.get("email")

                # Get or create user in our DB
                user = db.query(User).filter(User.supabase_id == supabase_id).first()
                if not user:
                    user = User(
                        email=email,
                        supabase_id=supabase_id,
                        name=user_data.get("user_metadata", {}).get("full_name", "")
                    )
                    db.add(user)
                    db.commit()
                    db.refresh(user)

                return user
        else:
            # Dev mode: decode JWT manually
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
            user_id = payload.get("sub")
            if not user_id:
                raise HTTPException(status_code=401, detail="Invalid token")

            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                raise HTTPException(status_code=401, detail="User not found")
            return user

    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication error: {str(e)}")


async def get_current_user_optional(
    credentials: HTTPAuthorizationCredentials = Security(security),
    db: Session = Depends(get_db)
) -> User:
    try:
        return await get_current_user(credentials, db)
    except Exception:
        return None
