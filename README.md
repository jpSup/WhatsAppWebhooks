# WhatsApp Webhook Server

A Next.js application designed specifically for handling WhatsApp Business API webhooks with TypeScript support and serverless functions.

## Features

- **Webhook Verification**: Automatic webhook verification for WhatsApp setup
- **Message Processing**: Handle all WhatsApp message types (text, image, audio, video, documents, location, contacts)
- **Signature Verification**: Secure webhook signature validation using HMAC-SHA256
- **TypeScript Support**: Full type definitions for WhatsApp webhook payloads
- **API Routes**: Clean separation of concerns with dedicated API endpoints
- **Real-time Dashboard**: Web interface to monitor webhook status and activity
- **Serverless Ready**: Optimized for deployment on Vercel, Netlify, or similar platforms

## API Endpoints

### Webhook Endpoints

- `GET /api/webhook` - Webhook verification endpoint for WhatsApp setup
- `POST /api/webhook` - Main webhook endpoint for receiving WhatsApp messages

### Monitoring Endpoints

- `GET /api/health` - Health check endpoint
- `GET /api/status` - Server status and statistics

## Quick Start

1. **Clone and install**

   ```bash
   git clone <your-repo>
   cd whatsapp-webhooks
   npm install
   ```

2. **Create `.env.local`**

   ```env
   WHATSAPP_VERIFY_TOKEN=your_verify_token_here
   WHATSAPP_WEBHOOK_SECRET=your_app_secret_here
   WHATSAPP_ACCESS_TOKEN=your_access_token_here
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
   ```

3. **Start the app**

   ```bash
   npm run dev
   ```

4. **Expose your local server with ngrok**

   ```bash
   ngrok http 3000
   ```

5. **Open the dashboard**
   Visit [http://localhost:3000](http://localhost:3000)

## Local Setup Guide

This project is designed for local experimentation with:

- **Next.js** handling webhook requests
- **ngrok** exposing your local server to Meta
- **WhatsApp Cloud API** sending and receiving messages
- **Ollama** generating AI replies locally

### 1. Install prerequisites

- Node.js 20 or later
- An ngrok account and installed ngrok CLI
- An Ollama installation from [https://ollama.com](https://ollama.com)
- A Meta developer app with WhatsApp enabled

### 2. Set up Ollama

Install and pull the model used by this app:

```bash
ollama pull qwen2.5:7b
```

Then verify Ollama is available:

```bash
ollama list
```

The app talks to Ollama locally at `http://localhost:11434` via [src/utils/llm-service.ts](src/utils/llm-service.ts).

### 3. Configure environment variables

Create or update `.env.local` in the project root.

```env
WHATSAPP_VERIFY_TOKEN=your_verify_token_here
WHATSAPP_WEBHOOK_SECRET=your_app_secret_here
WHATSAPP_ACCESS_TOKEN=your_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
```

Where each value comes from:

- **`WHATSAPP_VERIFY_TOKEN`**: you choose this value yourself. It can be any strong random string. The exact same value must also be entered in the Meta Developer Portal webhook configuration.
- **`WHATSAPP_WEBHOOK_SECRET`**: use your Meta app's **App Secret** from **App Settings -> Basic**.
- **`WHATSAPP_ACCESS_TOKEN`**: from **WhatsApp -> API Setup** in the Meta Developer Portal.
- **`WHATSAPP_PHONE_NUMBER_ID`**: from **WhatsApp -> API Setup** in the Meta Developer Portal.

Do not commit `.env.local` to source control.

### 4. Start the local services

In one terminal:

```bash
npm run dev
```

In another terminal:

```bash
ngrok http 3000
```

Copy the generated HTTPS forwarding URL from ngrok.

### 5. Configure the webhook in Meta

In the Meta Developer Portal:

1. Open your app.
2. Go to **WhatsApp -> Configuration -> Webhook**.
3. Set the callback URL to:

   ```text
   https://your-ngrok-url.ngrok-free.app/api/webhook
   ```

4. Set the verify token to the exact value from `WHATSAPP_VERIFY_TOKEN`.
5. Click **Verify and Save**.
6. Subscribe to the `messages` field.

### 6. Test the full flow

1. Send a WhatsApp message to the configured test number.
2. Meta sends the webhook event to your ngrok URL.
3. ngrok forwards it to `POST /api/webhook`.
4. The app validates the webhook, loads user state, and generates a reply.
5. The app sends the reply back through the WhatsApp Cloud API.

## AI Integration

The AI reply path is:

- [src/app/api/webhook/route.ts](src/app/api/webhook/route.ts) receives the webhook
- [src/utils/whatsapp-ai.ts](src/utils/whatsapp-ai.ts) builds the response request
- [src/utils/llm-service.ts](src/utils/llm-service.ts) calls Ollama
- [src/utils/whatsapp-api.ts](src/utils/whatsapp-api.ts) sends the final reply back to WhatsApp

If Ollama is not running or the model is unavailable, the app falls back to simple non-AI responses.

You can check the AI health endpoint here once the app is running:

- `GET /api/llm-health`

## WhatsApp Configuration

### 1. Webhook Verification

Set your webhook URL in the WhatsApp Business API configuration:

- **Webhook URL**: `https://your-domain.com/api/webhook` or your ngrok URL during local development
- **Verify Token**: Use the same value as `WHATSAPP_VERIFY_TOKEN`

### 2. Webhook Subscription

Subscribe to the following webhook fields:

- `messages` - For receiving messages
- `message_deliveries` - For delivery status updates

## Message Handling

The webhook automatically processes different message types:

- **Text Messages**: `message.text.body`
- **Media Messages**: Images, audio, video, documents with metadata
- **Location Messages**: Latitude, longitude, name, address
- **Contact Messages**: Shared contact information
- **Interactive Messages**: Button clicks, list selections

### Custom Message Processing

Add your custom logic in `/src/app/api/webhook/route.ts`:

```typescript
function handleTextMessage(message: WhatsAppMessage) {
  const text = message.text?.body;

  // Add your custom text processing logic here
  if (text?.toLowerCase().includes("hello")) {
    // Send automated response
    sendWhatsAppMessage(message.from, "Hello! How can I help you?");
  }
}
```

## Deployment

### Vercel

```bash
npm install -g vercel
vercel --prod
```

### Docker

```bash
docker build -t whatsapp-webhook .
docker run -p 3000:3000 whatsapp-webhook
```

### Environment Variables for Production

Set these in your deployment platform:

- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_WEBHOOK_SECRET`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── webhook/         # Main webhook handler
│   │   ├── health/          # Health check endpoint
│   │   └── status/          # Status monitoring
│   ├── page.tsx             # Dashboard UI
│   └── layout.tsx           # App layout
├── types/
│   └── whatsapp.ts          # WhatsApp API type definitions
└── utils/
    └── webhook-helpers.ts   # Utility functions
```

## Security

- **Signature Verification**: All webhook requests are verified using HMAC-SHA256
- **Environment Variables**: Sensitive data stored in environment variables
- **Input Sanitization**: All user inputs are sanitized before processing
- **Rate Limiting**: Consider implementing rate limiting for production

## Monitoring

The dashboard at `/` provides:

- Real-time server status
- Total webhook requests received
- Last request timestamp
- Configuration validation
- Environment status

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Message Handlers

1. Create handler function in `/src/app/api/webhook/route.ts`
2. Add message type to the switch statement in `processWhatsAppMessage`
3. Update types in `/src/types/whatsapp.ts` if needed

## Troubleshooting

### Common Issues

1. **Webhook verification failed**
   - Check `WHATSAPP_VERIFY_TOKEN` matches the value entered in Meta exactly
   - Ensure the callback URL points to your current ngrok URL
   - Make sure your local dev server is running on port 3000

2. **Signature verification failed**
   - Verify `WHATSAPP_WEBHOOK_SECRET` matches your Meta app's App Secret
   - For local testing, if no secret is configured, the app skips signature validation

3. **Messages not received**
   - Confirm the webhook subscription includes `messages`
   - Check the ngrok tunnel is still running and the URL has not changed
   - Check server logs for webhook validation or parsing errors
   - Verify your WhatsApp test number is correctly configured in Meta

4. **AI replies not working**
   - Check Ollama is installed and running
   - Run `ollama list` and confirm `qwen2.5:7b` is present
   - Test `GET /api/llm-health`
   - If Ollama is unavailable, the app should still return fallback responses

### Debugging

Enable detailed logging by checking the console output or implement custom logging:

```typescript
import { logWebhookData } from "web/utils/webhook-helpers";

logWebhookData("Debug message", "info");
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details
