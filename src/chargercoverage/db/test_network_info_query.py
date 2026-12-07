from unittest.mock import MagicMock

from chargercoverage.db import dbaccess


def test_network_info_handles_missing_network_and_parameters(monkeypatch):
    cursor = MagicMock()
    cursor.fetchall.side_effect = [[], [(None, None, None)], []]
    connection = MagicMock()
    connection.cursor.return_value.__enter__.return_value = cursor
    monkeypatch.setattr(dbaccess, "config", lambda: {})
    monkeypatch.setattr(dbaccess.psycopg, "connect", lambda **kwargs: connection)
    connection.__enter__.return_value = connection

    info = dbaccess.get_network_info("O'Brien")

    assert info.evse_levels.dc_count == 0
    assert "charging speeds is unavailable" in info.describe()
    assert cursor.execute.call_count == 3
    for call in cursor.execute.call_args_list:
        assert call.args[1] == ("O'Brien",)
        assert "%s" in call.args[0]
    assert "country, AS" not in cursor.execute.call_args_list[0].args[0]
