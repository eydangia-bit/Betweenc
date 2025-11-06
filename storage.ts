import { type User, type InsertUser, type Discussion, type InsertDiscussion, type Comment, type InsertComment } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getDiscussions(): Promise<Discussion[]>;
  getDiscussion(id: string): Promise<Discussion | undefined>;
  createDiscussion(discussion: InsertDiscussion): Promise<Discussion>;
  incrementDiscussionViews(id: string): Promise<void>;
  incrementDiscussionReplies(id: string): Promise<void>;
  
  getComments(discussionId?: string): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  likeComment(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private discussions: Map<string, Discussion>;
  private comments: Map<string, Comment>;

  constructor() {
    this.users = new Map();
    this.discussions = new Map();
    this.comments = new Map();
    
    this.seedData();
  }

  private seedData() {
    const seedDiscussions: Discussion[] = [
      {
        id: '1',
        title: '¿Cómo negociar mejor salario en entrevistas?',
        author: 'María González',
        category: 'Consejos',
        replies: 3,
        views: 156,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
      },
      {
        id: '2',
        title: 'Mi experiencia trabajando remoto desde Perú',
        author: 'Carlos Pérez',
        category: 'Experiencias',
        replies: 2,
        views: 203,
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000)
      },
      {
        id: '3',
        title: 'Recursos para aprender Python desde cero',
        author: 'Ana Torres',
        category: 'Aprendizaje',
        replies: 1,
        views: 342,
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000)
      },
      {
        id: '4',
        title: '¿Qué certificaciones son más valoradas?',
        author: 'Luis Ramírez',
        category: 'Preguntas',
        replies: 0,
        views: 127,
        timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000)
      }
    ];

    const seedComments: Comment[] = [
      {
        id: '1',
        discussionId: null,
        author: 'María González',
        content: '¡Excelente plataforma! Encontré trabajo en solo 2 semanas gracias a los recursos y el mapa de empleos.',
        likes: 12,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
      },
      {
        id: '2',
        discussionId: null,
        author: 'Carlos Pérez',
        content: 'Los cursos de preparación para entrevistas me ayudaron mucho. Muy recomendado para todos.',
        likes: 8,
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000)
      },
      {
        id: '3',
        discussionId: null,
        author: 'Ana Torres',
        content: 'Me encanta la comunidad. Aquí he encontrado mucho apoyo y consejos valiosos.',
        likes: 15,
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000)
      }
    ];

    seedDiscussions.forEach(d => this.discussions.set(d.id, d));
    seedComments.forEach(c => this.comments.set(c.id, c));
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getDiscussions(): Promise<Discussion[]> {
    return Array.from(this.discussions.values()).sort((a, b) => 
      b.timestamp.getTime() - a.timestamp.getTime()
    );
  }

  async getDiscussion(id: string): Promise<Discussion | undefined> {
    return this.discussions.get(id);
  }

  async createDiscussion(insertDiscussion: InsertDiscussion): Promise<Discussion> {
    const id = randomUUID();
    const discussion: Discussion = {
      ...insertDiscussion,
      id,
      replies: 0,
      views: 0,
      timestamp: new Date()
    };
    this.discussions.set(id, discussion);
    return discussion;
  }

  async incrementDiscussionViews(id: string): Promise<void> {
    const discussion = this.discussions.get(id);
    if (discussion) {
      discussion.views++;
      this.discussions.set(id, discussion);
    }
  }

  async incrementDiscussionReplies(id: string): Promise<void> {
    const discussion = this.discussions.get(id);
    if (discussion) {
      discussion.replies++;
      this.discussions.set(id, discussion);
    }
  }

  async getComments(discussionId?: string): Promise<Comment[]> {
    const allComments = Array.from(this.comments.values());
    if (discussionId !== undefined) {
      return allComments.filter(c => c.discussionId === discussionId)
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    }
    return allComments.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = {
      ...insertComment,
      discussionId: insertComment.discussionId ?? null,
      id,
      likes: 0,
      timestamp: new Date()
    };
    this.comments.set(id, comment);
    
    if (insertComment.discussionId) {
      await this.incrementDiscussionReplies(insertComment.discussionId);
    }
    
    return comment;
  }

  async likeComment(id: string): Promise<void> {
    const comment = this.comments.get(id);
    if (comment) {
      comment.likes++;
      this.comments.set(id, comment);
    }
  }
}

export const storage = new MemStorage();
