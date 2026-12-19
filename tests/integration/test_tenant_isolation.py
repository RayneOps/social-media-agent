"""Org B must not be able to see or change anything belonging to Org A."""
from conftest import PROFILE


def _seed(client, acct):
    r = client.post(f"/calendar/generate/{acct['organization_id']}", headers=acct["headers"])
    assert r.status_code == 200, r.text
    return client.get(f"/calendar/items/{acct['organization_id']}", headers=acct["headers"]).json()


def test_cannot_read_other_org(client, owner, other_owner):
    _seed(client, owner)
    a, hb = owner["organization_id"], other_owner["headers"]
    for path in [f"/calendar/items/{a}", f"/analytics/summary/{a}", f"/onboarding/status/{a}",
                 f"/payments/subscription/{a}", f"/engagement/opportunities/{a}"]:
        r = client.get(path, headers=hb)
        assert r.status_code == 404, f"{path} leaked: {r.status_code} {r.text}"


def test_cannot_write_other_org(client, owner, other_owner):
    a, hb = owner["organization_id"], other_owner["headers"]
    assert client.post(f"/calendar/generate/{a}", headers=hb).status_code == 404
    assert client.post(f"/onboarding/business-profile/{a}", json=PROFILE, headers=hb).status_code == 404
    assert client.post(f"/onboarding/brand-guidelines/{a}", json={}, headers=hb).status_code == 404
    assert client.post(f"/onboarding/knowledge/{a}", json={"title": "x", "content": "y"}, headers=hb).status_code == 404
    assert client.post(f"/payments/checkout/{a}", json={"plan_name": "Growth"}, headers=hb).status_code == 404
    assert client.post(f"/engagement/action/{a}", json={"opportunity_id": "s", "action_type": "like"}, headers=hb).status_code == 404
    # A's profile untouched
    status = client.get(f"/onboarding/status/{a}", headers=owner["headers"]).json()
    assert status["business_profile"]["business_name"] == PROFILE["business_name"]


def test_cannot_touch_other_orgs_items(client, owner, other_owner):
    items = _seed(client, owner)
    item_id, hb = items[0]["id"], other_owner["headers"]
    assert client.patch(f"/calendar/item/{item_id}", json={"caption": "hijack"}, headers=hb).status_code == 404
    assert client.post(f"/calendar/approve/{item_id}", headers=hb).status_code == 404
    assert client.post(f"/calendar/reject/{item_id}", headers=hb).status_code == 404
    assert client.post(f"/publishing/trigger/{item_id}", headers=hb).status_code == 404
    after = client.get(f"/calendar/items/{owner['organization_id']}", headers=owner["headers"]).json()
    assert after[0]["caption"] == items[0]["caption"] and after[0]["status"] == "AWAITING_APPROVAL"


def test_item_lists_are_scoped(client, owner, other_owner):
    _seed(client, owner)
    _seed(client, other_owner)
    a_items = client.get(f"/calendar/items/{owner['organization_id']}", headers=owner["headers"]).json()
    b_items = client.get(f"/calendar/items/{other_owner['organization_id']}", headers=other_owner["headers"]).json()
    assert {i["organization_id"] for i in a_items} == {owner["organization_id"]}
    assert {i["organization_id"] for i in b_items} == {other_owner["organization_id"]}
    assert not {i["id"] for i in a_items} & {i["id"] for i in b_items}


def test_malformed_ids_are_404_not_500(client, owner):
    h = owner["headers"]
    assert client.get("/calendar/items/not-a-uuid", headers=h).status_code == 404
    assert client.post("/calendar/approve/not-a-uuid", headers=h).status_code == 404
