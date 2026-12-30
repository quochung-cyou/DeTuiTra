import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiApiKeysState } from "@/hooks/useAiApiKeys";
import { NewApiKeyForm } from "./NewApiKeyForm";
import { ApiKeyListItem } from "./ApiKeyListItem";

export function AiApiKeysManager({ keys }: { keys: AiApiKeysState }) {
  const { apiKeys, newApiKey, setNewApiKey, showKeys } = keys;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quản lý API Keys</CardTitle>
        <CardDescription>
          Thêm các API Key từ Google (Gemini), Groq hoặc OpenAI để sử dụng trong quỹ
        </CardDescription>
      </CardHeader>
      <CardContent>
        <NewApiKeyForm value={newApiKey} onChange={setNewApiKey} onAdd={keys.addApiKey} />

        <div>
          <h4 className="text-sm font-medium mb-3">API Keys hiện tại</h4>
          {apiKeys.length > 0 ? (
            <div className="space-y-3">
              {apiKeys.map((key) => (
                <ApiKeyListItem
                  key={key.id}
                  apiKey={key}
                  visible={!!showKeys[key.id]}
                  onToggleVisible={() => keys.toggleKeyVisibility(key.id)}
                  onToggleActive={() => keys.toggleApiKeyActive(key.id)}
                  onRemove={() => keys.removeApiKey(key.id)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center p-6 border border-dashed rounded-lg text-muted-foreground">
              Chưa có API key nào được thêm vào quỹ này
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
