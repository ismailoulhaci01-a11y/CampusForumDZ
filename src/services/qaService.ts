import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { buildSearchTokens, normalizeText, tokenizeText } from '../lib/search';
import { answerSchema, generateSafeId, questionSchema } from '../lib/validation';
import type { AcademicModule, Answer, Question, UserProfile } from '../types/models';

export async function listQuestionsByModule(moduleId: string, includeAll = false): Promise<Question[]> {
  try {
    const q = includeAll
      ? query(collection(db, 'questions'), where('moduleId', '==', moduleId), orderBy('createdAt', 'desc'), limit(50))
      : query(
          collection(db, 'questions'),
          where('status', '==', 'published'),
          where('moduleId', '==', moduleId),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function listRecentQuestions(max = 20, includeAll = false): Promise<Question[]> {
  try {
    const q = includeAll
      ? query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(max))
      : query(
          collection(db, 'questions'),
          where('status', '==', 'published'),
          orderBy('createdAt', 'desc'),
          limit(max)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function searchQuestions(params: {
  keyword: string;
  moduleId?: string;
  includeAll?: boolean;
}): Promise<Question[]> {
  const { keyword, moduleId, includeAll = false } = params;
  const tokens = tokenizeText(keyword);

  try {
    let q;
    if (tokens.length > 0 && !moduleId) {
      q = query(
        collection(db, 'questions'),
        where('status', '==', 'published'),
        where('searchTokens', 'array-contains', tokens[0]),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
    } else if (moduleId) {
      q = includeAll
        ? query(collection(db, 'questions'), where('moduleId', '==', moduleId), orderBy('createdAt', 'desc'), limit(50))
        : query(
            collection(db, 'questions'),
            where('status', '==', 'published'),
            where('moduleId', '==', moduleId),
            orderBy('createdAt', 'desc'),
            limit(50)
          );
    } else {
      q = includeAll
        ? query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(50))
        : query(
            collection(db, 'questions'),
            where('status', '==', 'published'),
            orderBy('createdAt', 'desc'),
            limit(50)
          );
    }

    const snap = await getDocs(q);
    const all = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
    const normQuery = normalizeText(keyword);
    if (!normQuery) return all;

    return all.filter((item) => {
      const haystack = normalizeText(`${item.title} ${item.body} ${item.tags.join(' ')} ${item.moduleCode}`);
      return tokens.every((tok) => haystack.includes(tok)) || haystack.includes(normQuery);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function getQuestionById(questionId: string): Promise<Question | null> {
  try {
    const snap = await getDoc(doc(db, 'questions', questionId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Question, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `questions/${questionId}`);
  }
}

export async function createQuestion(params: {
  author: UserProfile;
  module: AcademicModule;
  title: string;
  body: string;
  tags: string[];
}): Promise<string> {
  const cleanTags = params.tags
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 5);
  const parsed = questionSchema.parse({
    moduleId: params.module.id,
    title: params.title,
    body: params.body,
    tags: cleanTags,
  });

  const id = generateSafeId('q');
  const searchTokens = buildSearchTokens(parsed.title, parsed.tags, params.module.code);

  try {
    await setDoc(doc(db, 'questions', id), {
      authorId: params.author.uid,
      authorName: params.author.displayName.slice(0, 80),
      authorRole: params.author.role,
      universityId: params.module.universityId,
      facultyId: params.module.facultyId,
      departmentId: params.module.departmentId,
      academicYearId: params.module.academicYearId,
      semesterId: params.module.semesterId,
      moduleId: params.module.id,
      moduleCode: params.module.code,
      moduleNameEn: params.module.nameEn,
      moduleNameAr: params.module.nameAr,
      title: parsed.title,
      body: parsed.body,
      tags: parsed.tags,
      searchTokens,
      status: 'published',
      acceptedAnswerId: '',
      answerCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `questions/${id}`);
  }
}

export async function updateQuestionContent(params: {
  questionId: string;
  moduleCode: string;
  title: string;
  body: string;
  tags: string[];
}): Promise<void> {
  const cleanTags = params.tags
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 5);
  const searchTokens = buildSearchTokens(params.title, cleanTags, params.moduleCode);
  try {
    await updateDoc(doc(db, 'questions', params.questionId), {
      title: params.title.trim().slice(0, 180),
      body: params.body.trim().slice(0, 6000),
      tags: cleanTags,
      searchTokens,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `questions/${params.questionId}`);
  }
}

export async function softDeleteQuestion(questionId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'questions', questionId), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `questions/${questionId}`);
  }
}

export async function setAcceptedAnswer(questionId: string, answerId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'questions', questionId), {
      acceptedAnswerId: answerId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `questions/${questionId}`);
  }
}

export async function listAnswersForQuestion(questionId: string, includeAll = false): Promise<Answer[]> {
  try {
    const q = includeAll
      ? query(collection(db, 'answers'), where('questionId', '==', questionId), orderBy('createdAt', 'asc'), limit(100))
      : query(
          collection(db, 'answers'),
          where('questionId', '==', questionId),
          where('status', '==', 'published'),
          orderBy('createdAt', 'asc'),
          limit(100)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Answer, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'answers');
  }
}

export async function createAnswer(params: {
  author: UserProfile;
  question: Question;
  body: string;
}): Promise<string> {
  const parsed = answerSchema.parse({ questionId: params.question.id, body: params.body });
  const answerId = generateSafeId('ans');
  const qRef = doc(db, 'questions', params.question.id);
  const aRef = doc(db, 'answers', answerId);

  try {
    await runTransaction(db, async (tx) => {
      const qSnap = await tx.get(qRef);
      if (!qSnap.exists()) throw new Error('Question not found');
      const currentCount = Number(qSnap.data().answerCount || 0);

      tx.set(aRef, {
        questionId: params.question.id,
        moduleId: params.question.moduleId,
        universityId: params.question.universityId,
        authorId: params.author.uid,
        authorName: params.author.displayName.slice(0, 80),
        authorRole: params.author.role,
        body: parsed.body,
        status: 'published',
        voteCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(qRef, {
        answerCount: currentCount + 1,
        updatedAt: serverTimestamp(),
      });
    });
    return answerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `answers/${answerId}`);
  }
}

export async function updateAnswerBody(answerId: string, body: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'answers', answerId), {
      body: body.trim().slice(0, 6000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `answers/${answerId}`);
  }
}

export async function softDeleteAnswer(questionId: string, answerId: string): Promise<void> {
  const qRef = doc(db, 'questions', questionId);
  const aRef = doc(db, 'answers', answerId);
  try {
    await runTransaction(db, async (tx) => {
      const qSnap = await tx.get(qRef);
      tx.update(aRef, {
        status: 'deleted',
        updatedAt: serverTimestamp(),
      });
      if (qSnap.exists()) {
        const currentCount = Number(qSnap.data().answerCount || 0);
        tx.update(qRef, {
          answerCount: Math.max(0, currentCount - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `answers/${answerId}`);
  }
}

/**
 * Loads the current user's vote IDs for a specific question to avoid unbounded scans.
 */
export async function listUserVotesForQuestion(userId: string, questionId: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, 'votes'),
      where('userId', '==', userId),
      where('questionId', '==', questionId),
      limit(100)
    );
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => String(d.data().answerId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'votes');
  }
}

/**
 * Atomic single-upvote toggle using deterministic vote doc ID `{answerId}_{uid}`.
 * Matches `getAfter()` / `existsAfter()` guarantees in firestore.rules.
 */
export async function toggleAnswerVote(params: {
  answerId: string;
  questionId: string;
  userId: string;
}): Promise<{ voted: boolean; voteCount: number }> {
  const voteId = `${params.answerId}_${params.userId}`;
  const voteRef = doc(db, 'votes', voteId);
  const answerRef = doc(db, 'answers', params.answerId);

  try {
    return await runTransaction(db, async (tx) => {
      const [voteSnap, answerSnap] = await Promise.all([tx.get(voteRef), tx.get(answerRef)]);
      if (!answerSnap.exists()) throw new Error('Answer not found');
      const currentVotes = Number(answerSnap.data().voteCount || 0);

      if (voteSnap.exists()) {
        const nextVotes = Math.max(0, currentVotes - 1);
        tx.delete(voteRef);
        tx.update(answerRef, {
          voteCount: nextVotes,
          updatedAt: serverTimestamp(),
        });
        return { voted: false, voteCount: nextVotes };
      }

      const nextVotes = currentVotes + 1;
      tx.set(voteRef, {
        answerId: params.answerId,
        questionId: params.questionId,
        userId: params.userId,
        value: 1,
        createdAt: serverTimestamp(),
      });
      tx.update(answerRef, {
        voteCount: nextVotes,
        updatedAt: serverTimestamp(),
      });
      return { voted: true, voteCount: nextVotes };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `votes/${voteId}`);
  }
}
