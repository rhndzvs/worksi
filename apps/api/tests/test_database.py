from unittest.mock import MagicMock, Mock

from sqlalchemy.exc import OperationalError

from app.db import session


def test_database_check_returns_false_when_connection_fails(monkeypatch) -> None:
    unavailable_engine = Mock()
    unavailable_engine.connect.side_effect = OperationalError(
        "SELECT 1", {}, Exception("database unavailable")
    )
    monkeypatch.setattr(session, "engine", unavailable_engine)

    assert session.check_database_connection() is False


def test_database_check_returns_true_when_query_succeeds(monkeypatch) -> None:
    available_engine = MagicMock()
    monkeypatch.setattr(session, "engine", available_engine)

    assert session.check_database_connection() is True
    available_connection = available_engine.connect.return_value.__enter__.return_value
    available_connection.execute.assert_called_once()
