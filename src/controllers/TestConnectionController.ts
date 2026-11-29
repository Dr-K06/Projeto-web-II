
import express, { Request, Response } from 'express';

const Router = express.Router();

// Rota de teste de conexão
Router.get('/test-connection', (req: Request, res: Response) => {
  return res.status(200).json({
    mensagem: 'Conexão com a API estabelecida com sucesso! rota de teste de conexão',
  });
});

export default Router;
