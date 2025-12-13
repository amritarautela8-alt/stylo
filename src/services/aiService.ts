const APP_ID = import.meta.env.VITE_APP_ID;
const AI_API_URL = 'https://api-integrations.appmedo.com/app-879kt2prrkld/api-rLob8RdzAOl9/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse';

interface AIMessage {
  role: 'user' | 'model';
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
}

export const analyzeClothingColors = async (imageData: string): Promise<string[]> => {
  const base64Data = imageData.split(',')[1];
  
  const messages: AIMessage[] = [
    {
      role: 'user',
      parts: [
        { text: 'Analyze this clothing item and identify the main colors. Return ONLY a JSON array of color names, like ["blue", "white", "red"]. Be specific with color names.' },
        {
          inlineData: {
            mimeType: 'image/webp',
            data: base64Data
          }
        }
      ]
    }
  ];

  try {
    const response = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': APP_ID
      },
      body: JSON.stringify({ contents: messages })
    });

    if (!response.ok) {
      throw new Error('AI API request failed');
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const jsonData = JSON.parse(line.slice(6));
              const text = jsonData.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) {
                fullText += text;
              }
            } catch (e) {
              console.error('Error parsing AI response:', e);
            }
          }
        }
      }
    }

    const jsonMatch = fullText.match(/\[.*?\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return ['unknown'];
  } catch (error) {
    console.error('Error analyzing colors:', error);
    return ['unknown'];
  }
};

export const generateOutfitSuggestion = async (
  itemsData: Array<{ category: string; colors: string[]; imageData: string }>,
  occasion: string
): Promise<string> => {
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { 
      text: `I have these clothing items. Please suggest how to style them together for ${occasion}. Consider color coordination and fashion principles. Provide a brief, friendly styling suggestion (2-3 sentences).` 
    }
  ];

  itemsData.forEach((item, index) => {
    parts.push({ text: `\n\nItem ${index + 1}: ${item.category}, colors: ${item.colors.join(', ')}` });
    parts.push({
      inlineData: {
        mimeType: 'image/webp',
        data: item.imageData.split(',')[1]
      }
    });
  });

  const messages: AIMessage[] = [{ role: 'user', parts }];

  try {
    const response = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': APP_ID
      },
      body: JSON.stringify({ contents: messages })
    });

    if (!response.ok) {
      throw new Error('AI API request failed');
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const jsonData = JSON.parse(line.slice(6));
              const text = jsonData.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) {
                fullText += text;
              }
            } catch (e) {
              console.error('Error parsing AI response:', e);
            }
          }
        }
      }
    }

    return fullText || 'Great combination! These items work well together.';
  } catch (error) {
    console.error('Error generating outfit suggestion:', error);
    return 'Unable to generate styling suggestion at this time.';
  }
};
