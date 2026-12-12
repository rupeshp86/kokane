from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app import models, provision_admin
from app.db import Base


def test_provision_admin_creates_no_sample_records(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path / 'provision.db'}")
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine)
    monkeypatch.setattr(provision_admin, "SessionLocal", sessions)

    args = ("admin@example.com", "Workspace Admin", "strong-test-password")
    assert provision_admin.provision_admin(*args)
    assert not provision_admin.provision_admin(*args)
    with sessions() as db:
        assert db.scalar(select(func.count()).select_from(models.User)) == 1
        assert db.scalar(select(func.count()).select_from(models.Client)) == 0
