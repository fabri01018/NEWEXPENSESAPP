Great — your answers already define a **very clear MVP**. I'll summarize your idea and refine it a bit so it becomes a **clear product spec**, and then I’ll ask a few **final defining questions** that will affect implementation.

---

# Refined App Idea (Based on Your Answers)

### Core concept

An **Android app that digitizes grocery receipts** by taking a photo, extracting the items using AI, and storing them so you can **see how much you spend each month on groceries**.

The app is **not meant to optimize spending**, only to **track it automatically**.

---

# MVP User Flow

### 1. User submits receipt

User opens the app and taps:

```
Scan Receipt
```

Then:

- takes a **photo of the receipt**

---

### 2. AI extracts the receipt

The system extracts:

```
item name (raw receipt line)
price
total price
```

Example output:

```
BARILLA PENNE RIGATE N.73   €1.49
BANANA BIO                  €2.30
MILK 1L                     €1.20
```

Total:

```
€4.99
```

---

### 3. User confirmation screen

User **must confirm or edit** the extracted items.

Example UI:

```
Receipt - 15 Apr 2026

BARILLA PENNE RIGATE N.73   €1.49
BANANA BIO                  €2.30
MILK 1L                     €1.20

Total: €4.99
```

User can:

- edit item name
- edit price
- delete items
- add missing items

Then press:

```
Save Receipt
```

---

### 4. Data stored

Each receipt contains:

```
receipt_id
date
total_price
items[]
```

Each item:

```
name
price
receipt_id
```

---

### 5. Monthly statistics

Main screen shows:

```
April 2026

Total spent: €247.34
Receipts scanned: 18
```

Optional later:

```
March: €221
February: €198
```

---

# Suggested App Structure

### Screen 1 — Home

```
April spending

€247.34

Scan Receipt
View Receipts
```

---

### Screen 2 — Receipt Capture

Camera screen.

---

### Screen 3 — AI Processing

Loading screen:

```
Analyzing receipt...
```

---

### Screen 4 — Confirmation

Editable receipt.

---

### Screen 5 — Receipt History

List:

```
15 Apr  €32.10
13 Apr  €18.40
11 Apr  €27.90
```

Tap → view receipt.

---

# AI Pipeline (Simple Version)

Step 1
Take photo

Step 2
Send image to AI API.

Step 3
Prompt the model:

Example:

```
Extract all items from this grocery receipt.

Return JSON with:
- item name
- item price
- total price

Keep item names exactly as written on the receipt.
```

Example output:

```
{
 "items":[
  {"name":"BARILLA PENNE RIGATE N.73","price":1.49},
  {"name":"BANANA BIO","price":2.30},
  {"name":"MILK 1L","price":1.20}
 ],
 "total":4.99
}
```

---

# Database (Very Simple)

You only need **two tables**.

### Receipts

```
id
date
total
created_at
```

---

### Items

```
id
receipt_id
name
price
```

---

# Tech Stack (MVP)

Decisions for the first version:


| Area                     | Choice                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Platform**             | Android focus; **React Native** with **Expo**                                                                                                                         |
| **Language**             | **just and only javascript**                                                                                                                                          |
| **Navigation**           | **Expo Router** or **React Navigation** (pick one)                                                                                                                    |
| **Camera / images**      | **expo-image-picker** and/or **expo-camera** for capture                                                                                                              |
| **Local database**       | **SQLite** via **expo-sqlite** (receipts and items on device)                                                                                                         |
| **AI**                   | **Cloud API** with vision / image input; receipt image sent to the provider; JSON extraction as in the AI Pipeline section (provider TBD: e.g. OpenAI, Google Gemini) |
| **Networking**           | **Online only** for MVP (no offline queue); show an error if the device is offline when processing                                                                    |
| **Auth / backend**       | **None** — single-user, personal app; no accounts or sync server for v1                                                                                               |
| **Privacy / compliance** | Personal use; no GDPR-specific requirements for this phase                                                                                                            |


