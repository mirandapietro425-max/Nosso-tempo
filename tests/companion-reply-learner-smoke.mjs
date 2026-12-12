import assert from 'node:assert/strict';
import {
  addLearnedReply,
  findLearnedReply,
  learnedReplyStats,
  removeLearnedReplyForQuestion,
  removeLearnedRepliesForProfile,
  sanitizeLearnedReplies,
} from '../js/companion/reply-learner.js';

const profilePietro = 'pietro';
const profileEmily = 'emilly';
let examples = [];
examples = addLearnedReply(examples, {
  profile: profilePietro,
  question: 'Como posso acalmar a ansiedade antes da prova de taekwondo?',
  answer: 'Respira devagar, escolhe uma coisa que controlas e lembra do quanto treinaste.',
  now: 100,
});

const similar = findLearnedReply('O que faço para controlar a ansiedade antes do campeonato de taekwondo?', examples, { profile: profilePietro });
assert.equal(similar?.answer, 'Respira devagar, escolhe uma coisa que controlas e lembra do quanto treinaste.');
assert(similar.similarity >= 0.45, 'O resultado deve expor a similaridade usada para a decisão.');
assert.equal(findLearnedReply('Qual é a capital da Islândia?', examples, { profile: profilePietro }), null, 'O modelo deve se abster de perguntas fora do exemplo aprendido.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', examples, { profile: profileEmily }), null, 'O exemplo de Pietro não pode aparecer no perfil de Emily.');

examples = addLearnedReply(examples, {
  profile: profileEmily,
  question: 'Como posso acalmar a ansiedade antes da prova de taekwondo?',
  answer: 'Vamos pensar num plano tranquilo juntas e pedir apoio se precisares.',
  now: 200,
});
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', examples, { profile: profileEmily })?.answer, 'Vamos pensar num plano tranquilo juntas e pedir apoio se precisares.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', examples, { profile: profilePietro })?.answer, 'Respira devagar, escolhe uma coisa que controlas e lembra do quanto treinaste.');

const duplicate = addLearnedReply(examples, {
  profile: profilePietro,
  question: 'como posso acalmar a ansiedade antes da prova de taekwondo?',
  answer: 'A correção validada deve atualizar o exemplo já existente.',
  now: 300,
});
assert.equal(duplicate.length, 2, 'A mesma pergunta normalizada não deve criar cópias infinitas.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', duplicate, { profile: profilePietro })?.answer, 'A correção validada deve atualizar o exemplo já existente.');
const rejected = removeLearnedReplyForQuestion(duplicate, { profile: profilePietro, question: 'Como posso acalmar a ansiedade antes da prova de taekwondo?' });
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', rejected, { profile: profilePietro }), null, 'Feedback negativo sem correção deve remover a resposta antes aprovada para essa pergunta.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', rejected, { profile: profileEmily })?.answer, 'Vamos pensar num plano tranquilo juntas e pedir apoio se precisares.', 'A remoção no perfil de Pietro não pode alterar a resposta de Emily.');
assert.equal(learnedReplyStats(duplicate, profilePietro).examples, 1);
assert.equal(learnedReplyStats(duplicate, profilePietro).feedbacks, 2);

let capped = [...duplicate];
for (let index = 0; index < 85; index++) {
  capped = addLearnedReply(capped, {
    profile: profilePietro,
    question: `Pergunta especial ${index} sobre piano`,
    answer: `Resposta de teste ${index}`,
    now: 400 + index,
  });
}
assert.equal(learnedReplyStats(capped, profilePietro).examples, 80, 'O limite de 80 deve ser aplicado separadamente por perfil.');
assert.equal(learnedReplyStats(capped, profileEmily).examples, 1, 'Adicionar muitos exemplos de Pietro não deve expulsar os de Emily.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', capped, { profile: profileEmily })?.answer, 'Vamos pensar num plano tranquilo juntas e pedir apoio se precisares.');

const restored = sanitizeLearnedReplies(JSON.parse(JSON.stringify(duplicate)), profilePietro);
assert.equal(restored.length, 1, 'O round-trip de persistência deve manter somente os dados do perfil atual.');
assert.equal(findLearnedReply('Como posso acalmar a ansiedade antes da prova de taekwondo?', restored, { profile: profilePietro })?.answer, 'A correção validada deve atualizar o exemplo já existente.');
assert.deepEqual(removeLearnedRepliesForProfile(duplicate, profilePietro).map(item => item.profile), [profileEmily]);

console.log('OK — TF-IDF/k-NN supervisionado, abstenção, feedback atualizado, persistência e separação de perfis verificados.');
