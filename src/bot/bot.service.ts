import { ChatId } from "./../../node_modules/node-telegram-bot-api/dist/types/schemas.d";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Student } from "./schema/bot.schema";
import { Model } from "mongoose";
import TelegramBot from "node-telegram-bot-api";

@Injectable()
export class BotService {
  private bot: TelegramBot;

  private teacherId: number = Number(process.env.TEACHER_ID as string);

  private selectedStudent: Map<number, number> = new Map();

  constructor(@InjectModel(Student.name) private StudentModel: Model<Student>) {
    this.bot = new TelegramBot(process.env.BOT_TOKEN as string, {
      polling: true,
    });

    this.bot.setMyCommands([
      { command: "/start", description: "Botdan ro'yxatdan o'tish" },
      { command: "/commands", description: "Tugmalar chiqadi" },
    ]);

    this.bot.onText(/\/start/, async (msg) => {
      const chatId: number = msg.from?.id as number;

      const foundedStudent = await this.StudentModel.findOne({ chatId });

      if (!foundedStudent && chatId !== this.teacherId) {
        await this.StudentModel.create({
          chatId,
          firstName: msg.from?.first_name,
        });
      } else {
        this.bot.sendMessage(
          chatId,
          `Assalomu alaykum ${msg.from?.first_name}, Muvaffaqiyatli ro'yxatdan o'tdingiz. Botdan foydalanishingiz mumkin.`,
        );
      }
      return;
    });

    //students
    this.bot.onText(/\/students/, async (msg) => {
      const chatId: number = msg.from?.id as number;

      if (chatId !== this.teacherId) {
        this.bot.sendMessage(chatId, "Bu so'rov faqat admin uchun");
      }

      await this.studentList();
    });

    //commands
    this.bot.onText(/\/commands/, (msg) => {
      const chatId: number = msg.from?.id as number;

      this.bot.sendMessage(chatId, "Commands", {
        reply_markup: {
          keyboard: [
            [{text: "Photo"}],
            [{ text: "Location", request_location: true }, { text: "Phone number", request_contact: true }],
          ],
          resize_keyboard: true,
        },
      });
    });

    this.bot.on("callback_query", (query) => {
      const data = query.data;

      if (data?.startsWith("selected:")) {
        const studentId: number = Number(data.split(":")[1]);
        this.selectedStudent.set(this.teacherId, studentId);
        this.bot.answerCallbackQuery(query.id);
        this.bot.sendMessage(
          this.teacherId,
          "Student tanlandi xabar yozing aks xolda bekor qiling",
          {
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: "Bekor qilish",
                    callback_data: "cancel: " + studentId,
                  },
                ],
              ],
            },
          },
        );
      }
    });

    this.bot.on("callback_query", (query) => {
      const data = query.data;

      if (data?.startsWith("cancel:")) {
        this.selectedStudent.delete(this.teacherId);
        this.bot.answerCallbackQuery(query.id)  
        this.bot.sendMessage(this.teacherId, "Boshqa student tanlash", {
          reply_markup: {
            inline_keyboard: [
              [{ text: "Boshqa student tanlash", callback_data: "show:" }],
            ],
          },
        });
      }
    });

    //show students list
    this.bot.on("callback_query",async (query) => {
      const data = query.data

      if(data?.startsWith("show:")){
        this.bot.answerCallbackQuery(query.id)
        await this.studentList()
      }
    })

    //message
    this.bot.on("message", (msg) => {
      const chatId: number = msg.from?.id as number;

      if (
        msg.text === "/start" ||
        msg.text === "/commands" ||
        msg.text === "/students"
      ){
        
        return;
      }

      if(msg.text === "Photo") {
        this.bot.sendPhoto(chatId, "Rasmni sotib olish", )
      }

      //message from student

      if (chatId !== this.teacherId) {
        this.bot.sendMessage(
          this.teacherId,
          `${msg.from?.first_name}: ${msg.text}`,
        );

        if (msg.photo) {
          this.bot.sendPhoto(this.teacherId, msg.photo[0].file_id);
        }

        if (msg.video) {
          this.bot.sendVideo(this.teacherId, msg.video.file_id);
        }

        if (msg.audio) {
          this.bot.sendAudio(this.teacherId, msg.audio[0].file_id);
        }

        if (msg.voice) {
          this.bot.sendVoice(this.teacherId, msg.voice.file_id);
        }

        if (msg.video_note) {
          this.bot.sendVideoNote(this.teacherId, msg.video_note.file_id);
        }

        if (msg.contact) {
          this.bot.sendContact(
            this.teacherId,
            msg.contact.phone_number,
            msg.contact.first_name,
          );
        }

        if (msg.location) {
          this.bot.sendLocation(
            this.teacherId,
            msg.location.latitude,
            msg.location.longitude,
          );
        }
        return;
      }
      //message from teacher
      if (chatId === this.teacherId) {
        const studentId:number = Number(this.selectedStudent.get(this.teacherId))

        this.bot.sendMessage(studentId, `${msg.text}`);

        if (msg.photo) {
          this.bot.sendPhoto(studentId, msg.photo[0].file_id);
        }

        if (msg.video) {
          this.bot.sendVideo(studentId, msg.video.file_id);
        }

        if (msg.audio) {
          this.bot.sendAudio(studentId, msg.audio[0].file_id);
        }

        if (msg.voice) {
          this.bot.sendVoice(studentId, msg.voice.file_id);
        }

        if (msg.video_note) {
          this.bot.sendVideoNote(studentId, msg.video_note.file_id);
        }

        if (msg.contact) {
          this.bot.sendContact(
            studentId,
            msg.contact.phone_number,
            msg.contact.first_name,
          );
        }

        if (msg.location) {
          this.bot.sendLocation(
            studentId,
            msg.location.latitude,
            msg.location.longitude,
          );
        }
        return;
      }
    });
  }

  async studentList() {
    const students = await this.StudentModel.find();

    const buttons = students.map((student) => {
      return [
        {
          text: student.firstName,
          callback_data: `selected:${student.chatId}`,
        },
      ];
    });

    this.bot.sendMessage(this.teacherId, "Ro'yxatdan o'tkan studentlar", {
      reply_markup: {
        inline_keyboard: buttons,
      },
    });
  }
}
