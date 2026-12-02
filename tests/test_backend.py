import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.main import app

class BackendTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health_does_not_claim_model_connection(self):
        result = self.client.get('/api/health').json()
        self.assertEqual(result['ollama_connection'], 'not_checked')

    def test_unknown_question_avoids_model(self):
        with patch('backend.main.infer') as inference:
            result = self.client.post('/api/chat', json={'question': 'astronomia'})
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json()['mode'], 'scope')
            inference.assert_not_called()

    def test_clinical_question_avoids_model(self):
        with patch('backend.main.infer') as inference:
            result = self.client.post('/api/chat', json={'question': 'medicamento para febre'})
            self.assertEqual(result.json()['sources'][0]['id'], 'POP-05')
            inference.assert_not_called()

    def test_missing_model_is_explicit(self):
        with patch('backend.main.MODEL', ''):
            result = self.client.post('/api/chat', json={'question': 'remarcar consulta'})
            self.assertEqual(result.status_code, 503)

    def test_model_path_with_mock(self):
        with patch('backend.main.MODEL', 'test-model'), patch('backend.main.infer', return_value='Resposta de teste [POP-01]') as inference:
            result = self.client.post('/api/chat', json={'question': 'remarcar consulta'})
            self.assertEqual(result.json()['mode'], 'ollama')
            self.assertEqual(result.json()['sources'][0]['id'], 'POP-01')
            inference.assert_called_once()

    def test_connection_failure_is_not_faked(self):
        with patch('backend.main.MODEL', 'test-model'), patch('backend.main.infer', side_effect=TimeoutError):
            self.assertEqual(self.client.post('/api/chat', json={'question': 'boleto'}).status_code, 503)

    def test_invalid_input(self):
        for question in ['', '   ', 'a' * 1501]:
            self.assertEqual(self.client.post('/api/chat', json={'question': question}).status_code, 422)

    def test_cors_restricts_public_origins(self):
        headers={'Origin':'https://example.com','Access-Control-Request-Method':'POST'}
        response=self.client.options('/api/chat',headers=headers)
        self.assertNotIn('access-control-allow-origin',response.headers)
        headers['Origin']='http://127.0.0.1:8000'
        response=self.client.options('/api/chat',headers=headers)
        self.assertEqual(response.headers['access-control-allow-origin'],headers['Origin'])
