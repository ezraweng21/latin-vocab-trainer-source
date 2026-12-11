# Latin Vocab Trainer

**[Open the live trainer](https://ezraweng21.github.io/latin-vocab-trainer/)** · 1,000 entries and custom quiz ranges

Studying long Latin vocab lists on paper felt slow and tedious, so I built a trainer that lets me pick the exact range I need and type the forms and meanings from memory. It helps me get through more words in a session while actually practicing recall.

- Practice forms and meanings in separate rounds, or use study and assessment modes.
- Accept alternate meanings and save a preferred definition for each word.
- Review a whole range, star difficult words, and save progress in the browser.
- Carry progress across devices with optional Google sign-in and Firestore sync.

## Run locally

The hosted trainer includes the full vocabulary. To run this source checkout, put a vocabulary array in `data/vocab.json`. Each entry uses this shape:

```json
[
  {
    "id": 1,
    "section": "S",
    "head": "stella",
    "full": "stella, stellae",
    "pos": "noun",
    "definition": "star",
    "definitionOptions": ["star"],
    "defaultDefinition": "star",
    "page": 1,
    "reading": "",
    "sourceForm": "stella, stellae"
  }
]
```

Copy `site/firebase-config.example.js` to `site/firebase-config.js`. The empty configuration enables browser-only progress. For Google sync, use your own Firebase web configuration, enable the Google authentication provider, and apply the included [Firestore rules](firestore.rules).

```sh
python tools/build_site_data.py
python -m http.server 8000 --directory site
```

Open `http://localhost:8000/` to practice.

## Tests

```sh
node tools/test_answer_check.js
node tools/test_guided_practice.js
node tools/test_progress_store.js
node tools/test_cloud_progress.js
```
