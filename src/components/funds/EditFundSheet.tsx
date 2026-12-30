import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ReactNode } from "react";
import { Fund } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditFundForm } from "@/hooks/useEditFundForm";
import { FundBasicInfoForm } from "./edit/FundBasicInfoForm";
import { AiApiKeysManager } from "./edit/AiApiKeysManager";
import { AiUsageStatsCard } from "./edit/AiUsageStatsCard";

interface EditFundSheetProps {
  fund: Fund;
  children: ReactNode;
}

export function EditFundSheet({ fund, children }: EditFundSheetProps) {
  const form = useEditFundForm(fund);

  return (
    <Sheet open={form.isOpen} onOpenChange={form.handleOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <form onSubmit={form.handleSubmit}>
          <SheetHeader>
            <SheetTitle>Chỉnh sửa quỹ</SheetTitle>
            <SheetDescription>
              Cập nhật thông tin của quỹ
            </SheetDescription>
          </SheetHeader>

          <Tabs value={form.activeTab} onValueChange={form.setActiveTab} className="w-full mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="general">Thông tin chung</TabsTrigger>
              <TabsTrigger value="ai">AI & API Keys</TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="pt-4">
              <FundBasicInfoForm
                name={form.name}
                onNameChange={form.setName}
                description={form.description}
                onDescriptionChange={form.setDescription}
                budget={form.budget}
                onBudgetChange={form.setBudget}
                selectedIcon={form.selectedIcon}
                onIconChange={form.setSelectedIcon}
              />
            </TabsContent>

            <TabsContent value="ai" className="pt-4">
              <AiApiKeysManager keys={form.keys} />
              {fund.aiUsageStats && <AiUsageStatsCard stats={fund.aiUsageStats} />}
            </TabsContent>
          </Tabs>

          <SheetFooter className="flex flex-col sm:flex-row gap-2 sm:gap-0 mt-4">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Hủy
              </Button>
            </SheetClose>
            <Button
              type="submit"
              disabled={!form.name || form.isLoading}
              className={form.isLoading ? "opacity-70" : ""}
            >
              {form.isLoading ? "Đang cập nhật..." : "Lưu thay đổi"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
