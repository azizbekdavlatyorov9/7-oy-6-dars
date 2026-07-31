import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export type StudentDocument = Student & Document 

@Schema()
export class Student {
  @Prop()
  chatId!:number;

  @Prop()
  firstName!:string;
}

export const StudentSchema = SchemaFactory.createForClass(Student)