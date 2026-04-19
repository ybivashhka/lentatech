"""Create authentication tables."""

from bond_portfolio_service.auth.database import DATABASE_URL, init_auth_database


def create_tables() -> None:
    init_auth_database()
    print("Auth database initialized:", DATABASE_URL)


if __name__ == "__main__":
    create_tables()
