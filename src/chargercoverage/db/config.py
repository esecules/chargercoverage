import os


def config():
    db = {
        "host": os.environ.get("POSTGRESQL_ADDON_HOST", "localhost"),
        "port": int(os.environ.get("POSTGRESQL_ADDON_PORT", "5432")),
        "dbname": os.environ.get("POSTGRESQL_ADDON_DB", "postgres"),
        "user": os.environ.get("POSTGRESQL_ADDON_USER", "postgres"),
        "password": os.environ.get("POSTGRESQL_ADDON_PASSWORD", "password"),
    }

    return db
