package Projeto.MeuBolso.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

import Projeto.MeuBolso.model.Conquista;

public interface ConquistaRepository extends MongoRepository<Conquista, String> {

    // Conquistas do usuário, da mais recente para a mais antiga.
    List<Conquista> findByUsuarioIdOrderByConcluidaEmDesc(String usuarioId);

    // Existência por _id determinístico: usada para nunca sobrescrever.
    boolean existsById(String id);
}
