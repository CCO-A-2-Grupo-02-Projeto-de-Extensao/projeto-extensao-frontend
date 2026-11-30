import api from "./api";

// E-mail de contato do clube, usado no "Esqueceu a senha". Vem do backend
// (app.contato.email) para o clube poder trocar sem rebuildar o frontend.
export async function buscarEmailContato() {
  const { data } = await api.get("/auth/contato");
  return data?.email;
}
