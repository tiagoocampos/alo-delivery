import axios from "axios";
import { sendEmail } from "../../config/mailer.js";
import prismaClient from "../../prisma/index.js";
import { normalizePhone } from "../../utils/phone.js";

interface CreateLeadServiceProps {
    name: string;
    businessName: string;
    whatsapp: string;
    businessType: string;
    website?: string | undefined;
}

const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

// Texto do lead vai num e-mail HTML: escapa para ninguém injetar marcação.
const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

type CreateLeadResult = "created" | "duplicate" | "ignored";

class CreateLeadService {
    async execute({ name, businessName, whatsapp, businessType, website }: CreateLeadServiceProps): Promise<CreateLeadResult> {
        // Honeypot preenchido = robô: responde como sucesso, mas não grava nada.
        if (website && website.trim() !== "") {
            return "ignored";
        }

        const phone = normalizePhone(whatsapp);

        // Mesmo WhatsApp nas últimas 24 h: já temos o contato, não duplica.
        const recent = await prismaClient.lead.findFirst({
            where: { whatsapp: phone, createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
            select: { id: true }
        });
        if (recent) {
            return "duplicate";
        }

        const lead = await prismaClient.lead.create({
            data: { name, businessName, whatsapp: phone, businessType },
            select: { id: true, createdAt: true }
        });

        // O lead já está salvo: falha no e-mail só vai para o log.
        const notifyTo = process.env.LEADS_NOTIFY_EMAIL;
        if (!notifyTo) {
            console.warn("[lead] LEADS_NOTIFY_EMAIL não configurado; aviso por e-mail não enviado.", lead.id);
        } else {
            try {
                await sendEmail({
                    to: notifyTo,
                    subject: `Novo interessado: ${businessName.slice(0, 80)} — Alô Delivery`,
                    htmlContent: `<h2>Novo interessado pela landing</h2>
<p><strong>Nome:</strong> ${escapeHtml(name)}</p>
<p><strong>Negócio:</strong> ${escapeHtml(businessName)}</p>
<p><strong>Tipo:</strong> ${escapeHtml(businessType)}</p>
<p><strong>WhatsApp:</strong> <a href="https://wa.me/${phone.length <= 11 ? `55${phone}` : phone}">${escapeHtml(phone)}</a></p>
<p><small>Recebido em ${lead.createdAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</small></p>`
                });
            } catch (error) {
                // Só o status/corpo da resposta, nunca o erro inteiro (carregaria a BREVO_API_KEY)
                // nem os dados do lead: o id basta para achar o registro.
                if (axios.isAxiosError(error)) {
                    console.error("[lead] falha ao enviar aviso por e-mail:", lead.id, error.response?.status, error.response?.data);
                } else {
                    console.error("[lead] falha ao enviar aviso por e-mail:", lead.id, error instanceof Error ? error.message : "erro");
                }
            }
        }

        return "created";
    }
}

export { CreateLeadService };
