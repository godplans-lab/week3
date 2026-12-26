# Andaluz AI - Week 3

Copy of the andaluzai.com website and administrator panel, 26 December 2026.
It holds everything built so far, including weeks 1 and 2.

## New this week

- **Fine-tune agents:** teach an agent by writing in the administrator panel or with a document (PDF, Word, TXT or MD), and test it as a visitor.
- **Voice conversation:** one press on the green phone button starts a hands-free call with an agent. Works on the website and in the administrator chat.
- **Any language:** agents answer in the language of the question, in typed chat and in voice conversations.
- **Agent voice setting:** the Microsoft Azure Speech key is entered in Settings and stays on the server.
- **Design:** new background colour for the agent descriptions.

## Folders

| Folder or file | Content |
|---|---|
| index.html, agents.html | Public website |
| admin.html | Administrator panel |
| api | Server code (PHP) and the agents' instructions |
| js, css, images | Scripts, styles and pictures |

## Keys

No passwords or API keys are in this copy. They are stored only on the server. To run the project elsewhere, copy api/config.example.php to api/config.php and add your own keys.
