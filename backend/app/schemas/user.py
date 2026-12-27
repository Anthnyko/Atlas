from pydantic import BaseModel, EmailStr, field_validator
from app.schemas.fields import LoginPassword, NewPassword

class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: NewPassword

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, value: str) -> str:
        return value.lower()

class UserLogin(UserBase):
    password: LoginPassword

class UserOut(UserBase):
    id: int

    class Config:
        from_attributes = True
