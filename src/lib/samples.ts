// Sample texts for the lab. All of them were written for this lab with an AI
// model's help: the "AI-style" ones exaggerate chat-model habits, and the
// "human-style" ones are SIMULATIONS of real student writing styles (formal,
// second-language, lab report, casual). For real evidence about false positives,
// test genuine student writing (with permission) on the False positives page.

export interface Sample {
  id: string;
  label: string;
  kind: "ai-style" | "human";
  note: string;
  text: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "ai-education",
    label: "AI-style: AI in education",
    kind: "ai-style",
    note: "Generated in the typical register of a chat assistant: even sentence lengths, stacked transitions, stock phrases.",
    text: `Artificial intelligence plays a crucial role in modern education. It offers new ways to personalize learning and support students with diverse needs. Furthermore, AI-powered tools can provide instant feedback that helps learners identify their strengths and weaknesses. It is important to note that these systems also raise significant ethical questions. Educators must navigate the complexities of data privacy, bias, and academic integrity. Moreover, institutions need to foster critical thinking so that students utilize these tools responsibly. A balanced approach can help schools harness the power of AI while protecting core educational values. In conclusion, the integration of AI in education is a testament to the evolving landscape of teaching and learning.`,
  },
  {
    id: "ai-energy",
    label: "AI-style: renewable energy",
    kind: "ai-style",
    note: "No obvious clichés in places, but very uniform sentence rhythm and safe, predictable wording.",
    text: `Renewable energy has become a central topic in global policy discussions. Solar and wind power offer clean alternatives to fossil fuels and reduce greenhouse gas emissions. However, the transition to renewable sources presents several challenges for governments and industries. Energy storage remains a key obstacle because solar and wind production can vary throughout the day. Additionally, upgrading the electrical grid requires substantial investment and careful long-term planning. Many countries are developing innovative policies to encourage private investment in clean technology. These efforts can create new jobs and strengthen local economies across different regions. Ultimately, a successful energy transition will depend on collaboration between governments, businesses, and communities.`,
  },
  {
    id: "ai-remote-work-page",
    label: "AI-style: full page on remote work (~550 words)",
    kind: "ai-style",
    note: "A full page in several paragraphs, the length of a typical short assignment. Useful for testing longer uploads.",
    text: `Remote work has transformed the way organizations operate in the modern economy. Over the past several years, companies across many industries have adopted flexible arrangements that allow employees to work from home for part or all of the week. This shift has created new opportunities for both workers and employers. However, it has also introduced a range of challenges that require careful consideration and thoughtful planning.

One of the most significant benefits of remote work is increased flexibility. Employees can often structure their days around personal responsibilities, such as caring for children or managing household tasks. Furthermore, the elimination of daily commutes saves time and reduces stress for many workers. Studies suggest that this flexibility can lead to higher job satisfaction and improved work-life balance. Additionally, organizations can access a broader talent pool, since geographic location is no longer a primary barrier to employment.

Despite these advantages, remote work presents several notable challenges. Communication can become more difficult when teams are not physically together. Important information may be lost or delayed when conversations take place through email or messaging platforms rather than face-to-face meetings. Moreover, some employees report feelings of isolation and disconnection from their colleagues. It is important to note that these issues can affect both individual well-being and overall team performance. Managers must navigate the complexities of maintaining a strong organizational culture in a distributed environment.

Technology plays a crucial role in addressing these challenges. Video conferencing tools, project management software, and collaborative platforms enable teams to coordinate their work effectively. These tools allow employees to share documents, track progress, and communicate in real time. However, technology alone cannot solve every problem. Organizations must also develop clear policies and expectations to ensure that remote work remains productive and sustainable. This includes setting guidelines for availability, response times, and meeting schedules.

Leadership is another key factor in the success of remote work. Effective leaders foster trust by focusing on outcomes rather than monitoring every activity. They provide regular feedback, recognize achievements, and create opportunities for informal social interaction. By doing so, they help employees feel valued and connected, even when working from different locations. Leaders who invest in training and professional development also demonstrate a commitment to the long-term growth of their teams.

Looking ahead, many experts believe that hybrid models will become the dominant approach. In a hybrid arrangement, employees divide their time between the office and remote locations. This model aims to combine the benefits of in-person collaboration with the flexibility of remote work. Nevertheless, implementing a hybrid model requires careful planning to ensure fairness and consistency across the organization.

In conclusion, remote work represents a significant shift in the modern workplace. While it offers numerous benefits, including flexibility and access to talent, it also requires organizations to address challenges related to communication, culture, and leadership. By leveraging technology and adopting thoughtful policies, companies can create a work environment that supports both productivity and employee well-being. Ultimately, the future of work will depend on the ability of organizations to adapt to changing expectations and embrace new ways of working.`,
  },
  {
    id: "human-casual",
    label: "Human-style (simulated): casual reflection",
    kind: "human",
    note: "Informal, uneven rhythm, specific details. Detectors usually score this as human.",
    text: `I didn't expect the lab to be this frustrating. We spent the whole first hour arguing about whether the sensor was even plugged in, and it was, Marco just had the wrong port selected in the software. Classic. Once it finally worked, the readings jumped all over the place. Why? Nobody knew. Our TA said it was probably the cheap thermometer, but I think we were holding it too close to the lamp, because when I moved it back the numbers calmed down almost straight away. Lesson learned. Next time I'm writing down every setting before we touch anything, even the boring ones, because the boring ones are what got us.`,
  },
  {
    id: "human-formal-l2",
    label: "Human-style (simulated): formal second-language essay",
    kind: "human",
    note: "Written the way many students are taught to write academic English: careful transitions, regular sentences, textbook vocabulary. This style is frequently misflagged.",
    text: `The internet has changed the way people communicate in many important ways. In the past, people needed to write letters or use the telephone to contact their family. Today, people can send a message to anyone in the world in a few seconds. Furthermore, social media allows people to share their opinions with a large audience. However, this change also has some negative effects on society. Many young people spend too much time on their phones and do not talk with their family. It is important to note that face-to-face communication is still necessary for strong relationships. In conclusion, the internet has many advantages, but people should use it in a responsible way.`,
  },
  {
    id: "human-lab-report",
    label: "Human-style (simulated): lab report methods",
    kind: "human",
    note: "Technical genres are formulaic by design: fixed structure, passive voice, repeated terms.",
    text: `The samples were prepared according to the standard protocol described in the course manual. Each sample was weighed on an analytical balance and dissolved in 50 mL of distilled water. The solutions were stirred for ten minutes at room temperature. The absorbance of each solution was measured at 450 nm using a UV-Vis spectrophotometer. A blank solution containing only distilled water was used to calibrate the instrument. Each measurement was repeated three times and the average value was recorded. The concentration of each sample was calculated using the calibration curve. All results were recorded in the laboratory notebook and checked by a second student.`,
  },
];
