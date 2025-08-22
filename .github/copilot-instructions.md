<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# WhatsApp Webhooks Next.js Project

This project is a Next.js application designed specifically for handling WhatsApp webhook POST requests with a focus on API routes and serverless functions.

## Project Context

- **Framework**: Next.js 15.5.0 (latest version)
- **Language**: TypeScript
- **Purpose**: Handle WhatsApp Business API webhook POST requests
- **Architecture**: Serverless functions and API routes
- **Environment**: Optimized for webhook processing

## Key Features

- Webhook verification and signature validation
- Complete WhatsApp message type handling
- Real-time dashboard for monitoring
- TypeScript type definitions for WhatsApp API
- Structured logging and error handling
- Environment configuration management

## Development Guidelines

- Focus on API routes in `/src/app/api/` directory
- Implement proper webhook validation and security
- Use TypeScript for type safety with WhatsApp API types
- Follow Next.js best practices for serverless functions
- Handle WhatsApp webhook payload formats correctly
- Implement proper error handling and structured logging
- Use the custom utility functions in `/src/utils/webhook-helpers.ts`
- Follow the type definitions in `/src/types/whatsapp.ts`

## API Endpoints

- `POST /api/webhook` - Main webhook endpoint for receiving WhatsApp messages
- `GET /api/webhook` - Webhook verification endpoint for WhatsApp setup
- `GET /api/health` - Health check endpoint
- `GET /api/status` - Server status and statistics

## Environment Variables Required

- `WHATSAPP_VERIFY_TOKEN` - Required for webhook verification
- `WHATSAPP_WEBHOOK_SECRET` - Optional, for signature validation
- `WHATSAPP_ACCESS_TOKEN` - Optional, for sending messages
- `WHATSAPP_PHONE_NUMBER_ID` - Optional, for message sending

## Project Structure

```
src/
├── app/
│   ├── api/           # API routes for webhook handling
│   ├── page.tsx       # Dashboard interface
│   └── layout.tsx     # App layout
├── types/
│   └── whatsapp.ts    # WhatsApp API type definitions
└── utils/
    └── webhook-helpers.ts # Utility functions for webhook processing
```
