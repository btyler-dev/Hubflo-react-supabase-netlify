
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface FormActionsProps {
  isSubmitting: boolean;
  isEditMode: boolean;
  isTemplate?: boolean;
}

const FormActions = ({ isSubmitting, isEditMode, isTemplate = false }: FormActionsProps) => {
  const navigate = useNavigate();
  
  const handleCancel = () => {
    if (isTemplate) {
      navigate("/settings/admin/templates");
    } else {
      navigate("/agents");
    }
  };

  return (
    <div className="flex justify-end space-x-4 pt-4">
      <Button
        type="button"
        variant="outline"
        onClick={handleCancel}
        disabled={isSubmitting}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        <Save className="h-4 w-4 mr-2" />
        {isSubmitting ? "Saving..." : isEditMode ? `Save ${isTemplate ? 'Template' : 'Agent'}` : `Create ${isTemplate ? 'Template' : 'Agent'}`}
      </Button>
    </div>
  );
};

export default FormActions;
