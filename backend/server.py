from flask import Flask, request, jsonify
import requests
from flask_cors import CORS
import traceback

app = Flask(__name__)
CORS(app)

# COLE AQUI SUAS CREDENCIAIS (as que você informou)
CLIENT_ID = "ci_vrd5s5f5o7wyw6w"
CLIENT_SECRET = "cs_2bfhl9swgwfs801k33or5yu7g"

MISTICPAY_ENDPOINT = "https://api.misticpay.com/api/transactions/create"

@app.route("/pix", methods=["POST"])
def gerar_pix():
    data = request.json or {}

    # Validação básica
    if "amount" not in data or "transactionId" not in data:
        return jsonify({"error": "Parâmetros inválidos. 'amount' e 'transactionId' são obrigatórios."}), 400

    amount = data.get("amount")
    payerName = data.get("payerName", "Cliente")
    payerDocument = data.get("payerDocument", "000.000.000-00")
    transactionId = data.get("transactionId")

    try:
        # A API da MisticPay espera um valor como 10 = R$10,00
        # Se o frontend enviou centavos (ex: 1090), convertemos para reais.
        # Heurística: se o valor >= 100 (provável centavos), divide por 100.
        if isinstance(amount, (int, float)) and amount >= 100:
            amount_to_send = round(amount / 100, 2)
        else:
            amount_to_send = amount

        payload = {
            "amount": amount_to_send,
            "payerName": payerName,
            "payerDocument": payerDocument,
            "transactionId": transactionId,
            "description": "Pedido Hamburgueria"
        }

        # Faz a requisição para a MisticPay
        resp = requests.post(
            MISTICPAY_ENDPOINT,
            headers={
                "ci": CLIENT_ID,
                "cs": CLIENT_SECRET,
                "Content-Type": "application/json"
            },
            json=payload,
            timeout=15
        )

        # Logging detalhado para debugar (veja no terminal)
        print("===> Requisição enviada para MisticPay:")
        print(payload)
        print("===> Resposta status:", resp.status_code)
        print("===> Resposta body:", resp.text)

        # Se MisticPay retornou erro (não 2xx), repassamos detalhado ao frontend
        if resp.status_code < 200 or resp.status_code >= 300:
            return jsonify({
                "error": "MisticPay retornou erro",
                "status_code": resp.status_code,
                "body": resp.text
            }), 502

        # Tentar decodificar JSON (segurança)
        try:
            resp_json = resp.json()
        except ValueError:
            return jsonify({"error": "Resposta da MisticPay não é JSON", "raw": resp.text}), 502

        # Retorna a resposta da MisticPay diretamente para o frontend
        return jsonify(resp_json)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": "Erro interno ao gerar PIX", "detail": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)

