// Sample texts for the lab. All of them were written for this lab with an AI
// model's help: the "AI-style" ones exaggerate chat-model habits, and the
// "human-style" ones are SIMULATIONS of real student writing styles (formal,
// second-language, lab report, casual). For real evidence about false positives,
// test genuine student writing (with permission) on the False positives page.
// The biostatistics AI samples are unedited current-model output (one CI was
// corrected so the sample is internally consistent); the human-style ones are
// simulations. Real human biostatistics prose used for testing (R package
// vignettes) is described in docs/DETECTOR-EVALUATION.md and is not shipped.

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
  {
    id: "bio-ai-methods",
    label: "Biostatistics, AI-written: RCT statistical methods",
    kind: "ai-style",
    note: "Current-model output, unedited. Methods sections are formulaic for humans too, so the style detector usually misses this one: a useful discussion point.",
    text: `The primary outcome was the change in systolic blood pressure from baseline to 12 weeks. We estimated that a sample size of 180 participants (90 per arm) would provide 80% power to detect a between-group difference of 5 mmHg, assuming a standard deviation of 12 mmHg and a two-sided significance level of 0.05, allowing for 10% loss to follow-up.

All analyses followed the intention-to-treat principle, with participants analyzed according to the group to which they were randomized. The primary outcome was analyzed using a linear mixed-effects model with fixed effects for treatment group, time, the treatment-by-time interaction, and baseline systolic blood pressure, and a random intercept for participant. Randomization was stratified by site, so site was included as a fixed effect. Results are reported as adjusted mean differences with 95% confidence intervals.

Missing outcome data were assumed to be missing at random, conditional on the observed covariates, and were handled implicitly through the mixed-effects model. As a sensitivity analysis, we used multiple imputation by chained equations with 50 imputed datasets, and we also performed a tipping-point analysis to assess the robustness of the findings to departures from the missing-at-random assumption.

Secondary outcomes were analyzed using generalized linear mixed models appropriate to the outcome type. Because these analyses were exploratory, no adjustment was made for multiple comparisons. All analyses were performed using R version 4.3.2.`,
  },
  {
    id: "bio-ai-results",
    label: "Biostatistics, AI-written: cohort study results",
    kind: "ai-style",
    note: "Current-model output. Number-dense results paragraphs give stylometry little to work with; expect a low or uncertain score.",
    text: `A total of 4,286 participants were included in the analysis, of whom 612 (14.3%) developed type 2 diabetes during a median follow-up of 8.4 years (interquartile range 6.1–10.2). Participants in the highest quartile of ultra-processed food intake were younger, more likely to be current smokers, and had a higher baseline body mass index than those in the lowest quartile.

In the fully adjusted Cox proportional hazards model, participants in the highest quartile had a 38% higher risk of incident diabetes compared with those in the lowest quartile (hazard ratio 1.38, 95% CI 1.09–1.74). A dose-response relationship was observed, with each 10% increase in the proportion of energy from ultra-processed foods associated with a 12% increase in risk (HR 1.12, 95% CI 1.05–1.20; P for trend = 0.002).

These associations were attenuated but remained statistically significant after further adjustment for body mass index (HR 1.24, 95% CI 1.02–1.51 for the highest versus lowest quartile). The results were consistent across subgroups defined by sex, age, and physical activity level, and sensitivity analyses excluding cases diagnosed in the first two years of follow-up yielded similar estimates.`,
  },
  {
    id: "bio-ai-lecture",
    label: "Biostatistics, AI-written: lecture notes on confounding",
    kind: "ai-style",
    note: "Current-model output in a teaching register. Explanatory prose like this is where the detector does best.",
    text: `Confounding occurs when the relationship between an exposure and an outcome is distorted by a third variable that is associated with both. In other words, a confounder provides an alternative explanation for an observed association.

For a variable to be a confounder, it generally needs to meet three conditions. First, it must be associated with the exposure. Second, it must be a cause (or a proxy for a cause) of the outcome, independent of the exposure. Third, it must not lie on the causal pathway between the exposure and the outcome. If a variable is a mediator, adjusting for it would remove part of the effect we are trying to estimate.

Consider a classic example: studies once suggested that coffee drinking was associated with lung cancer. However, coffee drinkers were also more likely to smoke, and smoking is a strong cause of lung cancer. Once smoking was taken into account, the association between coffee and lung cancer largely disappeared.

There are several ways to deal with confounding. At the design stage, researchers can use randomization, restriction, or matching. At the analysis stage, they can use stratification, multivariable regression, or methods such as propensity scores. It is important to remember that these analytic approaches can only adjust for confounders that have been measured. Unmeasured confounding remains a key limitation of observational research.`,
  },
  {
    id: "bio-human-lecture",
    label: "Biostatistics, human-style (simulated): lecture notes",
    kind: "human",
    note: "A simulation of a lecturer's own notes: terse, uneven, with asides. Not real student or staff writing.",
    text: `Week 6 - survival, part 2. Recap first since half of you missed Tuesday (the snow).

Censoring is not missing data in the usual sense. We know something: the person was event-free up to their last visit. Throwing them out biases the curve down. Treating them as events biases it down even more. KM uses them exactly as long as they are observed and then drops them from the risk set, nothing more clever than that.

The assumption that bites: censoring has to be non-informative. In the HF cohort we looked at, people who got sicker were moved to a different clinic and stopped turning up in our records. That is informative censoring and KM can't fix it. Ask yourself every time why someone left the study.

Log-rank: compares the whole curves, weights every time point equally. Fine when hazards are roughly proportional. When curves cross (the surgery vs. medical management example, lots of early deaths in the surgery arm then a benefit after a year or so) it can say "no difference" while the curves are obviously different. Look at the plot before you trust the p-value.

For Thursday: problem set 4, questions 2 and 5 only. Bring the R output, not screenshots of it.`,
  },
  {
    id: "bio-human-methods",
    label: "Biostatistics, human-style (simulated): thesis methods",
    kind: "human",
    note: "A simulation of a graduate student's methods paragraph, with the uneven detail of real drafts. Not real student writing.",
    text: `Data came from the 2019 and 2021 waves of the regional health survey (n = 3,412 after we dropped the 57 respondents with no postcode). Our outcome was self-reported hypertension, coded yes if the respondent said a doctor had ever told them they had high blood pressure, which undercounts undiagnosed cases; we come back to this in the limitations.

We fitted a mixed-effects logistic model with a random intercept for neighbourhood (63 neighbourhoods, median 48 respondents each, but three had fewer than ten). Fixed effects were age (restricted cubic spline, 4 knots at the default Harrell percentiles), sex, smoking, income tertile and survey wave. We did not adjust for BMI in the main model because we think it sits on the pathway from neighbourhood deprivation to hypertension; a model with BMI is in Supplementary Table S3.

Income was missing for 11.8% of people, more often for older women. We used multiple imputation (mice, 20 imputations, predictive mean matching) and pooled with Rubin's rules. My supervisor suggested also running a complete-case analysis, which gave very similar odds ratios (Table S4). Everything was done in R 4.2.1 with lme4; the code is on the lab's GitLab.`,
  },
];
