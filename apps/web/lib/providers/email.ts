import { Resend } from 'resend';
export async function sendEmail(to:string, subject:string, html:string){
  if(!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return {skipped:true,reason:'Email provider not configured'};
  const resend=new Resend(process.env.RESEND_API_KEY);
  const {data,error}=await resend.emails.send({from:process.env.RESEND_FROM,to:[to],subject,html});
  if(error) throw new Error(error.message); return data;
}
