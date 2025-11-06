import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertDiscussionSchema, insertCommentSchema } from "@shared/schema";
import multer from "multer";
import { Resend } from "resend";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/discussions", async (req, res) => {
    try {
      const discussions = await storage.getDiscussions();
      res.json(discussions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch discussions" });
    }
  });

  app.get("/api/discussions/:id", async (req, res) => {
    try {
      const discussion = await storage.getDiscussion(req.params.id);
      if (!discussion) {
        return res.status(404).json({ error: "Discussion not found" });
      }
      await storage.incrementDiscussionViews(req.params.id);
      res.json(discussion);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch discussion" });
    }
  });

  app.post("/api/discussions", async (req, res) => {
    try {
      const validatedData = insertDiscussionSchema.parse(req.body);
      const discussion = await storage.createDiscussion(validatedData);
      res.status(201).json(discussion);
    } catch (error) {
      res.status(400).json({ error: "Invalid discussion data" });
    }
  });

  app.get("/api/comments", async (req, res) => {
    try {
      const discussionId = req.query.discussionId as string | undefined;
      const comments = await storage.getComments(discussionId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/comments", async (req, res) => {
    try {
      const validatedData = insertCommentSchema.parse(req.body);
      const comment = await storage.createComment(validatedData);
      res.status(201).json(comment);
    } catch (error) {
      res.status(400).json({ error: "Invalid comment data" });
    }
  });

  app.post("/api/comments/:id/like", async (req, res) => {
    try {
      await storage.likeComment(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to like comment" });
    }
  });

  const upload = multer({ storage: multer.memoryStorage() });

  app.post("/api/send-application", upload.fields([
    { name: 'cv', maxCount: 1 },
    { name: 'additionalDocs', maxCount: 1 },
    { name: 'disabilityCert', maxCount: 1 }
  ]), async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const { jobTitle, jobCompany } = req.body;

      if (!process.env.RESEND_API_KEY) {
        return res.status(500).json({ error: "RESEND_API_KEY no está configurado" });
      }

      const resend = new Resend(process.env.RESEND_API_KEY);

      if (!files.cv || !files.cv[0]) {
        return res.status(400).json({ error: "El CV es requerido" });
      }

      const attachments: Array<{ filename: string; content: string }> = [];

      if (files.cv && files.cv[0]) {
        attachments.push({
          filename: files.cv[0].originalname,
          content: files.cv[0].buffer.toString('base64'),
        });
      }

      if (files.additionalDocs && files.additionalDocs[0]) {
        attachments.push({
          filename: files.additionalDocs[0].originalname,
          content: files.additionalDocs[0].buffer.toString('base64'),
        });
      }

      if (files.disabilityCert && files.disabilityCert[0]) {
        attachments.push({
          filename: files.disabilityCert[0].originalname,
          content: files.disabilityCert[0].buffer.toString('base64'),
        });
      }

      await resend.emails.send({
        from: "postulaciones@resend.dev",
        to: "eydangia@gmail.com",
        subject: `Nueva Postulación: ${jobTitle} - ${jobCompany}`,
        html: `
          <h2>Nueva Postulación Recibida</h2>
          <p><strong>Puesto:</strong> ${jobTitle}</p>
          <p><strong>Empresa:</strong> ${jobCompany}</p>
          <p><strong>Archivos adjuntos:</strong> ${attachments.length}</p>
          <ul>
            ${attachments.map(a => `<li>${a.filename}</li>`).join('')}
          </ul>
        `,
        attachments: attachments,
      });

      res.json({ success: true, message: "Postulación enviada exitosamente" });
    } catch (error) {
      console.error("Error sending application:", error);
      res.status(500).json({ error: "Error al enviar la postulación" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
