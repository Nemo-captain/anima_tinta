from procesamiento import segmentar_texto_deslizante, _obtener_tokenizer

texto_prueba = """
Introduction
The year 2020 was supposed to herald the arrival of self-driving cars. Five years earlier, a headline in The
Guardian predicted that “From 2020 you will become a permanent backseat driver” [1]. In 2016 Business
Insider assured us that “10 million self-driving cars will be on the road by 2020” [2]. Tesla Motors CEO
Elon Musk promised in 2019 that “A year from now, we’ll have over a million cars with full self-driving,
software...everything” [3].ASJDASD J
. . { ' !                 ? And 2020 was the target announced by several automobile companies to bring
self-driving cars to market [4, 5, 6].
Despite attempts to redefine “full self-driving” into existence [7], none of these predictions has come true. It’s
worth quoting AI expert Drew McDermott on what can happen when over-optimism about AI systems—in
particular, self-driving cars—turns out to be wrong:
Perhaps expectations are too high, and... this will eventually result in disaster. [S]uppose that five
years from now [funding] collapses miserably as autonomous vehicles fail to roll. Every startup
company fails. And there’s a big backlash so that you can’t get money for anything connected
with AI. Everybody hurriedly changes the names of their research projects to something else.
This condition [is] called the “AI Winter” [8].
What’s most notable is that McDermott’s warning is from 1984, when, like today, the field of AI was
awash with confident optimism about the near future of machine intelligence. McDermott was writing
about a cyclical pattern in the field. New, apparent breakthroughs would lead AI practitioners to predict
rapid progress, successful commercialization, and the near-term prospects of “true AI.” Governments and
companies would get caught up in the enthusiasm, and would shower the field with research and development
funding. AI Spring would be in bloom. When progress stalled, the enthusiasm, funding, and jobs would dry
up. AI Winter would arrive. Indeed, about five years after McDermott’s warning, a new AI winter set in.
In this chapter I explore the reasons for the repeating cycle of overconfidence followed by disappointment
in expectations about AI. I argue that over-optimism among the public, the media, and even experts can
1
arise from several fallacies in how we talk about AI and in our intuitions about the nature of intelligence.
Understanding these fallacies and their subtle influences can point to directions for creating more robust,
trustworthy, and perhaps actually intelligent AI systems.
Springs and Winters
Overconfident predictions about AI are as old as the field itself. In 1958, for example, the New York Times
reported on a demonstration by the US Navy of Frank Rosenblatt’s “perceptron” (a rudimentary precursor
to today’s deep neural networks): “The Navy revealed the embryo of an electronic computer today that it
expects will be able to walk, talk, see, write, reproduce itself, and be conscious of its existence” [9]. This
optimistic take was quickly followed by similar proclamations from AI pioneers, this time about the promise
of logic-based “symbolic” AI. In 1960 Herbert Simon declared that, “Machines will be capable, within twenty
years, of doing any work that a man can do” [10]. The following year, Claude Shannon echoed this prediction:
“I confidently expect that within a matter of 10 or 15 years, something will emerge from the laboratory which
is not too far from the robot of science fiction fame” [11]. And a few years later Marvin Minsky forecast that,
“Within a generation...the problems of creating ‘artificial intelligence’ will be substantially solved” [12].
The optimistic AI Spring of the 1960s and early 1970s, reflected in these predictions, soon gave way to the first
AI winter. Minsky and Papert’s 1969 book Perceptrons [13] showed that the kinds of problems solvable by
Rosenblatt’s perceptrons were very limited. In 1973 the Lighthill report [14] in the UK and the Department
of Defense’s “American Study Group” report in the US, commissioned by their respective governments to
assess prospects for AI in the near future, were both extremely negative about those prospects. This led to
sharp funding decreases and a downturn in enthusiasm for AI in both countries.
AI once again experienced an upturn in enthusiasm starting in the early 1980s with several new initiatives:
the rise of “expert systems” in industry [15], Japan’s huge investment in its “Fifth Generation” project
[16], which aimed for ambitious AI abilities as the core of a new generation of computing systems, the US’s
responding “Strategic Computing Initiative” [17], which provided large funding for progress into general AI,
as well as a new set of efforts on neural networks [18, 19], which generated new hopes for the field.
By the latter part of the 1980s, these optimistic hopes had all been dashed; again, none of these technologies
had achieved the lofty prom
ASJDASD J
. . { ' !                 ?
ises that had been made. Expert systems, which rely on humans to create rules
that capture expert knowledge of a particular domain, turned out to be brittle—that is, often unable to
generalize or adapt when faced with new situations. The problem was that the human experts writing the
rules actually rely on subconscious knowledge—what we might call “common sense”—that was not part of
the system’s programming. The AI approaches pursued under the Fifth Generation project and Strategic
Computing Initiative ran into similar problems of brittleness and lack of generality. The neural-network
approaches of the 1980s and 1990s likewise worked well on relatively simple examples but lacked the ability
to scale up to complex problems. Indeed, the late 1980’s marked the beginning of a new AI winter, and the
field’s reputation suffered. When I received my PhD in 1990, I was advised not to use the term “artificial
intelligence” on my job applications.
At the 50th anniversary commemoration of the 1956 Dartmouth Summer Workshop that launched the field,
AI pioneer John McCarthy, who had originally coined the term “Artificial Intelligence,” explained the issue
succinctly: “AI was harder than we thought” [20].
The 1990s and 2000s saw the meteoric rise of machine learning: the development of algorithms that create
predictive models from data. These approaches were typically inspired by statistics rather than by neuroscience or psychology, and were aimed at performing specific tasks rather than capturing general intelligence.
Machine-learning practitioners were often quick to differentiate their discipline from the then-discredited field
of AI.
However, around 2010, deep learning—in which brain-inspired multilayered neural networks are trained from
data—emerged from its backwater position and rose to superstar status in machine learning. Deep neural
networks had been around since the 1970s, but only recently, due to huge datasets scraped from the Web,
2
fast parallel computing chips, and innovations in training methods, could these methods scale up to a large
number of previously unsolved AI challenges. Deep neural networks are what power all of the major AI
advances we’ve seen in the past decade, including speech recognition, machine translation, chat bots, image
recognition, game playing, and protein folding, among others.
Suddenly the term “AI” started to appear everywhere, and there was all at once a new round of optimism
about the prospects of what has been variously called “general,” “true,” or “human-level” AI.

ASJDASD J
. . { ' !                 ?In surveys of AI researchers carried out in 2016 and 2018, the median prediction of those surveyed gave a
50 percent chance that human-level AI would be created by 2040–2060, though there was much variance
of opinion, both for sooner and later estimates [21, 22]. Even some of the most well-known AI experts
and entrepreneurs are in accord. Stuart Russell, co-author of a widely used textbook on AI, predicts that
“superintelligent AI” will “probably happen in the lifetime of my children” [23] and Sam Altman, CEO
of the AI company OpenAI, predicts that within decades, computer programs “will do almost everything,
including making new scientific discoveries that will expand our concept of ‘everything.’ ” [24] Shane Legg,
co-founder of Google DeepMind, predicted in 2008 that, “Human level AI will be passed in the mid-2020s”
[25], and Facebook’s CEO, Mark Zuckerberg, declared in 2015 that “One of [Facebook’s] goals for the next
five to 10 years is to basically get better than human level at all of the primary human senses: vision, hearing,
language, general cognition” [26].
However, in spite of all the optimism, it didn’t take long for cracks to appear in deep learning’s fa¸cade of
intelligence. It turns out that, like all AI systems of the past, deep-learning systems can exhibit brittleness—
unpredictable errors when facing situations that differ from the training data. This is because such systems
are susceptible to shortcut learning [27, 28]: learning statistical associations in the training data that allow
the machine to produce correct answers but sometimes for the wrong reasons. In other words, these machines
don’t learn the concepts we are trying to teach them, but rather they learn shortcuts to correct answers on
the training set—and such shortcuts will not lead to good generalizations. Indeed, deep learning systems
often cannot learn the abstract concepts that would enable them to transfer what they have learned to new
situations or tasks [29]. Moreover, such systems are vulnerable to attack from “adversarial perturbations”
[30]—specially engineered changes to the input that are either imperceptible or irrelevant to humans, but
that induce the system to make errors.
Despite extensive research on the limitations of deep neural networks, the sources of their brittleness and
vulnerability are still not completely understood. These networks, with their large number of parameters,
are complicated systems whose decision-making mechanisms can be quite opaque. However, it seems clear
from their non-humanlike errors and vulnerability to adversarial perturbations that these systems are not
actually understanding the data they process, at least not in the human sense of “understand.” It’s still
a matter of debate in the AI community whether such understanding can be achieved by adding network
layers and more training data, or whether something more fundamental is missing
At the time of this writing (mid-2021), several new deep-learning approaches are once again generating
considerable optimism in the AI community. Some of the hottest new areas are transformer architectures
using self-supervised (or “predictive”) learning [31], meta-learning [32], and deep reinforcement learning [33];
each of these has been cited as progress towards more general, human-like AI. While these and other new
innovations have shown preliminary promise, the AI cycle of springs and winters is likely to continue. The
field continually advances in relatively narrow areas, but the path toward human-level AI is less clear.
In the next sections I will argue that predictions about the likely timeline of human-level AI reflect our own
biases and lack of understanding of the nature of intelligence. In particular, I describe four fallacies in our
thinking about AI that seem most central to me. While these fallacies are well-known in the AI community,
many assumptions made by experts still fall victim to these fallacies, and give us a false sense of confidence
about the near-term prospects of “truly” intelligent machines.

ASJDASD J
. . { ' !                 ?

"""

fragmentos = segmentar_texto_deslizante(texto_prueba)

tokenizer = _obtener_tokenizer()
for i, frag in enumerate(fragmentos):
    n_tokens = len(tokenizer.encode(frag, add_special_tokens=False))
    print(f"\n--- Fragmento {i} ({n_tokens} tokens) ---")
    print(frag)