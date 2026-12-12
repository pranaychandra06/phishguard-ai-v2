def test_home_endpoint(client):

    response = client.get("/")

    assert response.status_code == 200


def test_health_endpoint(client):

    response = client.get("/api/health")

    assert response.status_code == 200


def test_swagger_documentation(client):

    response = client.get("/docs")

    assert response.status_code == 200


def test_openapi_schema(client):

    response = client.get("/openapi.json")

    assert response.status_code == 200
    assert "paths" in response.json()