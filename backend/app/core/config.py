from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings

# Published in this repo's history, so anyone could sign tokens with it.
LEAKED_JWT_SECRETS = {"supersecretkey123"}


class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    JWT_ALGORITHM: Literal["HS256", "HS384", "HS512"]
    ACCESS_TOKEN_EXPIRE_MINUTES: int

    class Config:
        env_file = ".env"

    @field_validator("JWT_SECRET")
    @classmethod
    def reject_leaked_secret(cls, value: str) -> str:
        if value in LEAKED_JWT_SECRETS:
            raise ValueError("JWT_SECRET is publicly known. Generate a new random one.")
        return value


settings = Settings()
