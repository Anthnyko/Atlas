from pydantic import BaseModel
from app.schemas.fields import TagName

class TagCreate(BaseModel):
    name: TagName

class TagOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True
