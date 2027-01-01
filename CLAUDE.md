# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `npm run dev` - Start development server (Next.js)
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint to check code quality
- `npm test` - Run reading-buffer and game-session unit tests
- `npm run typecheck` - Run TypeScript without emitting files

## Project Overview

This is a Zhuyin (Bopomofo) typing game built with Next.js, TypeScript, and React. Players type the Zhuyin pronunciation of displayed Chinese characters within a time limit.

## Architecture

### State Management Pattern
The app uses a custom hooks architecture with clear separation of concerns:

- `useTypingGame` (src/hooks/useTypingGame.ts) - Core typing logic, keyboard handling, word progression
- `useLogic` (src/hooks/useLogic.ts) - High-level game orchestration, connects typing and countdown
- `useCountdown` (src/hooks/useCountDown.ts) - Timer functionality

### Game State Flow
1. **'idle'** - Initial state, waiting for first keypress
2. **'start'** - Triggered on first valid key, starts countdown  
3. **'typing'** - Active gameplay state
4. **'end'** - Game over, show results

### Key Technical Components

**Word Generation & Management** (src/utils.ts):
- `getRandomWords()` generates word objects from src/words.json
- Dynamic line management removes completed lines when cursor reaches line 3
- Each word contains letterArr with individual letter state tracking

**Game Logic** (src/logic.ts):
- `updateCursor()` - DOM-based cursor positioning system
- `applyCommittedSyllable()` / `clearCommittedSyllable()` - Commit or reopen one syllable
- `updateWordCorrect()` - A word stays unfinished while any letter is null, then is correct only if every letter is correct

**Input Handling**:
- Composes one syllable at a time in a 注音 reading buffer (聲母 / 介音 / 韻母 / 聲調)
- A key whose slot is already filled replaces that slot until a tone key or Space commits
- Supports Zhuyin characters and 大千 QWERTY mappings
- Backspace removes the last filled slot, then can uncommit the previous syllable
- Accuracy is judged on the committed syllable; pre-commit corrections are not errors

### Firebase Integration
- Visit counter API endpoint at `/api/visit.js`
- Uses Firebase Admin SDK with environment variables for credentials
- Tracks page view count in Firestore

### Component Structure
- Components are functional with hooks, no class components
- Game component (src/components/game.tsx) orchestrates the main game flow
- WordContainer displays the typing interface with cursor overlay
- Mobile detection prevents gameplay on mobile devices

## Important Development Notes

- Game state is managed through refs and useState, not external state management
- Cursor positioning uses getBoundingClientRect() for precise placement
- Word progression triggers new word generation to maintain continuous gameplay
- 大千 QWERTY mappings live in `src/zhuyin/readingBuffer.ts`