import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  TextField,
  FormControl,
  InputLabel,
  Select as MuiSelect,
  MenuItem,
} from "@mui/material";
import {
  ArrowLeft,
  Building2,
  Globe,
  ImageIcon,
  Loader2,
  Plus,
  Quote,
  Target,
  ShieldCheck,
  Telescope,
  UploadCloud,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useApiConfig } from "@/hooks/useApiConfig";
import { canEditOrganizations } from "@/utils/organizationPermissions";
import {
  LockModulePicker,
  LockModuleSelection,
} from "@/components/organization/LockModulePicker";

const LIST_PATH = "/ops-console/master/location/account";

/**
 * Appends a nested object/array to FormData using bracket notation, so the
 * backend receives real structured params instead of a JSON string:
 *   arrays of objects -> key[0][field], arrays of primitives -> key[]
 */
const appendNested = (fd: FormData, key: string, value: unknown): void => {
  if (value === null || value === undefined) return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      if (item !== null && typeof item === "object") {
        appendNested(fd, `${key}[${i}]`, item);
      } else {
        fd.append(`${key}[]`, String(item));
      }
    });
    return;
  }
  if (typeof value === "object") {
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) =>
      appendNested(fd, `${key}[${k}]`, v)
    );
    return;
  }
  fd.append(key, String(value));
};

interface ParagraphItem {
  description: string;
  active: boolean;
}

interface OrganizationFormData {
  name: string;
  description: string;
  domain: string;
  sub_domain: string;
  front_domain: string;
  front_subdomain: string;
  country_id: string;
  active: boolean;
  logo: File | null;
  powered_by_logo: File | null;
  logoUrl: string | null;
  poweredByLogoUrl: string | null;
}

interface CEOInfo {
  name: string;
  description: string;
  photo: File | null;
  photoPreviewUrl: string | null;
  video: File | null;
  videoUrl: string | null;
}

const emptyForm: OrganizationFormData = {
  name: "",
  description: "",
  domain: "",
  sub_domain: "",
  front_domain: "",
  front_subdomain: "",
  country_id: "",
  active: true,
  logo: null,
  powered_by_logo: null,
  logoUrl: null,
  poweredByLogoUrl: null,
};

const emptyCeo: CEOInfo = {
  name: "",
  description: "",
  photo: null,
  photoPreviewUrl: null,
  video: null,
  videoUrl: null,
};

const fieldStyles = {
  height: { xs: 28, sm: 36, md: 45 },
  "& .MuiInputBase-input, & .MuiSelect-select": {
    padding: { xs: "8px", sm: "10px", md: "12px" },
  },
};

const multilineSx = {
  "& .MuiOutlinedInput-root": {
    height: "auto !important",
    padding: "2px !important",
    display: "flex",
  },
  "& .MuiInputBase-input[aria-hidden='true']": {
    flex: 0,
    width: 0,
    height: 0,
    padding: "0 !important",
    margin: 0,
    display: "none",
  },
  "& .MuiInputBase-input": { resize: "none !important" },
};

const selectMenuProps = {
  PaperProps: {
    style: {
      maxHeight: 224,
      backgroundColor: "white",
      border: "1px solid #e2e8f0",
      borderRadius: "8px",
      zIndex: 9999,
    },
  },
  disablePortal: false,
  disableScrollLock: true,
};

const domainRegex =
  /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?(\.[a-zA-Z]{2,})+$/;

const mapDescriptionObjectToArray = (
  obj?: Record<string, { text: string; bold: string }>
): ParagraphItem[] => {
  if (!obj) return [{ description: "", active: false }];
  return Object.keys(obj).map((key) => ({
    description: obj[key].text || "",
    active: obj[key].bold === "true",
  }));
};

// Card wrapper used for every form section
const SectionCard: React.FC<{
  icon: React.ElementType;
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ icon: Icon, title, description, children }) => (
  <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
    <header className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-brand-selected">
      <div className="w-9 h-9 rounded-lg bg-brand-light text-brand flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {description && <p className="text-xs text-gray-500">{description}</p>}
      </div>
    </header>
    <div className="p-6">{children}</div>
  </section>
);

// Toggle row (status, sync, ...)
const ToggleRow: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="flex items-center justify-between gap-4 p-4 border border-gray-200 rounded-lg">
    <div>
      <p className="text-sm font-medium text-gray-900">{title}</p>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
    <div className="flex items-center gap-2 shrink-0">{children}</div>
  </div>
);

// Repeatable paragraph block used for Welcome / Vision / Mission
const ParagraphSection: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  addLabel: string;
  placeholder: string;
  items: ParagraphItem[];
  setItems: React.Dispatch<React.SetStateAction<ParagraphItem[]>>;
  disabled: boolean;
}> = ({
  icon,
  title,
  description,
  addLabel,
  placeholder,
  items,
  setItems,
  disabled,
}) => {
  const update = (index: number, patch: Partial<ParagraphItem>) =>
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );

  return (
    <SectionCard icon={icon} title={title} description={description}>
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={index}
            className="border border-gray-200 rounded-lg p-4 bg-gray-50/60 space-y-3"
          >
            <TextField
              label={`Paragraph ${index + 1}`}
              placeholder={placeholder}
              value={item.description}
              onChange={(e) => update(index, { description: e.target.value })}
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              sx={multilineSx}
              InputProps={{ sx: fieldStyles }}
              InputLabelProps={{ shrink: true }}
              disabled={disabled}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={item.active}
                  onCheckedChange={(checked) =>
                    update(index, { active: checked === true })
                  }
                  disabled={disabled}
                />
                <span className="text-sm text-gray-700">Show in bold</span>
              </div>
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setItems((prev) => prev.filter((_, i) => i !== index))
                  }
                  className="h-6 w-6 p-0"
                  title="Remove paragraph"
                >
                  <X className="w-4 h-4 text-brand-error" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        onClick={() =>
          setItems((prev) => [...prev, { description: "", active: false }])
        }
        variant="outline"
        className="mt-4 border-brand text-brand hover:bg-brand-selected"
        disabled={disabled}
      >
        <Plus className="w-4 h-4 mr-1" /> {addLabel}
      </Button>
    </SectionCard>
  );
};

// Remove (×) button over a preview
const RemoveBadge: React.FC<{ onClick: () => void; label: string }> = ({
  onClick,
  label,
}) => (
  <button
    type="button"
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    }}
    className="absolute -top-1.5 -right-1.5 bg-white text-brand border border-gray-200 rounded-full w-5 h-5 text-xs flex items-center justify-center shadow hover:bg-brand hover:text-white"
    aria-label={label}
  >
    ×
  </button>
);

const LogoField: React.FC<{
  label: string;
  url: string | null;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  disabled: boolean;
}> = ({ label, url, onChange, onRemove, disabled }) => (
  <div className="space-y-2">
    <span className="text-sm font-medium text-gray-900">{label}</span>
    <label
      className={`flex flex-col items-center justify-center gap-2 h-40 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/60 text-center transition-colors ${
        disabled
          ? "opacity-60"
          : "cursor-pointer hover:border-brand hover:bg-brand-selected"
      }`}
    >
      {url ? (
        <div className="relative">
          <img
            src={url}
            alt={`${label} preview`}
            className="h-24 max-w-[200px] object-contain"
          />
          <RemoveBadge onClick={onRemove} label={`Remove ${label}`} />
        </div>
      ) : (
        <>
          <UploadCloud className="w-8 h-8 text-gray-400" />
          <span className="text-sm text-gray-600">Click to upload</span>
          <span className="text-xs text-gray-400">PNG, JPG or SVG</span>
        </>
      )}
      <input
        type="file"
        accept="image/*"
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
      />
    </label>
  </div>
);

// Drop-zone style picker for CEO photo / video
const MediaUploadField: React.FC<{
  label: string;
  kind: "image" | "video";
  url: string | null;
  fileName?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  disabled: boolean;
}> = ({ label, kind, url, fileName, onChange, onRemove, disabled }) => {
  const isImage = kind === "image";
  const Icon = isImage ? ImageIcon : Video;
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-gray-900">{label}</span>
      <label
        className={`relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/60 text-center transition-colors overflow-hidden h-48 ${
          disabled
            ? "opacity-60"
            : "cursor-pointer hover:border-brand hover:bg-brand-selected"
        }`}
      >
        {url ? (
          <>
            {isImage ? (
              <img
                src={url}
                alt={`${label} preview`}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <video
                src={url}
                controls
                className="h-full w-full object-contain bg-black"
                onClick={(e) => e.stopPropagation()}
              />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemove();
              }}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white text-brand border border-gray-200 shadow flex items-center justify-center hover:bg-brand hover:text-white"
              aria-label={`Remove ${label}`}
            >
              <X className="w-4 h-4" />
            </button>
            {fileName && (
              <span className="absolute bottom-2 left-2 max-w-[80%] truncate rounded bg-white/90 border border-gray-200 px-2 py-0.5 text-xs text-gray-700">
                {fileName}
              </span>
            )}
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-brand-light text-brand flex items-center justify-center">
              <Icon className="w-6 h-6" />
            </div>
            <span className="text-sm text-gray-700">
              Click to upload {isImage ? "photo" : "video"}
            </span>
            <span className="text-xs text-gray-400">
              {isImage ? "PNG, JPG or WEBP" : "MP4, MOV or WEBM"}
            </span>
          </>
        )}
        <input
          type="file"
          accept={isImage ? "image/*" : "video/*"}
          onChange={onChange}
          disabled={disabled}
          className="sr-only"
        />
      </label>
    </div>
  );
};

export const OrganizationFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { getFullUrl, getAuthHeader } = useApiConfig();
  const canEdit = canEditOrganizations();

  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countries, setCountries] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [formData, setFormData] = useState<OrganizationFormData>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [patmBcLinked, setPatmBcLinked] = useState(false);
  const [welcomeDescriptions, setWelcomeDescriptions] = useState<
    ParagraphItem[]
  >([{ description: "", active: false }]);
  const [visionList, setVisionList] = useState<ParagraphItem[]>([
    { description: "", active: false },
  ]);
  const [missionList, setMissionList] = useState<ParagraphItem[]>([
    { description: "", active: false },
  ]);
  const [ceoInfo, setCeoInfo] = useState<CEOInfo>(emptyCeo);
  // null = picker hasn't reported yet (edit: org's modules not loaded) -> don't send
  const [lockModuleSelections, setLockModuleSelections] = useState<
    LockModuleSelection[] | null
  >(null);

  const goBack = () => navigate(LIST_PATH);

  // Countries dropdown
  useEffect(() => {
    const loadCountries = async () => {
      try {
        const storedBaseUrl = localStorage.getItem("baseUrl");
        const storedToken = localStorage.getItem("token");
        const url = storedBaseUrl
          ? `${(storedBaseUrl.startsWith("http")
              ? storedBaseUrl
              : `https://${storedBaseUrl}`
            ).replace(/\/+$/, "")}/pms/countries.json`
          : getFullUrl("/pms/countries.json");
        const response = await fetch(url, {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: storedToken
              ? `Bearer ${storedToken}`
              : getAuthHeader(),
          },
        });
        if (!response.ok) return;
        const data = await response.json();
        if (Array.isArray(data)) {
          setCountries(
            data
              .filter((c) => c?.id && c?.name)
              .map((c) => ({ id: Number(c.id), name: String(c.name) }))
          );
        }
      } catch (error) {
        console.error("Error fetching countries:", error);
        toast.error("Error fetching countries");
      }
    };
    loadCountries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefill when editing
  const fetchOrganization = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(getFullUrl(`/organizations/${id}.json`), {
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        toast.error("Failed to fetch organization data");
        return;
      }
      const result = await response.json();
      const org = result.organization || result.data || result;
      const cfg = org?.other_config || {};

      setFormData({
        name: org?.name || "",
        description: org?.description || "",
        domain: org?.domain || "",
        sub_domain: org?.sub_domain || "",
        front_domain: org?.front_domain || "",
        front_subdomain: org?.front_subdomain || "",
        country_id: org?.country_id ? org.country_id.toString() : "",
        active: org?.active !== undefined ? org.active : true,
        logo: null,
        powered_by_logo: null,
        logoUrl: org?.attachfile?.document_url || null,
        poweredByLogoUrl: org?.powered_by_attachfile?.document_url || null,
      });
      setWelcomeDescriptions(
        mapDescriptionObjectToArray(cfg?.welcome?.description)
      );
      setVisionList(mapDescriptionObjectToArray(cfg?.vision?.description));
      setMissionList(mapDescriptionObjectToArray(cfg?.mission?.description));
      setPatmBcLinked(cfg?.patm_bc_linked === "true");
      setCeoInfo({
        name: cfg?.ceo_info?.name || "",
        description: cfg?.ceo_info?.description || "",
        photo: null,
        photoPreviewUrl: org?.ceo_photo?.document_url || null,
        video: null,
        videoUrl: org?.ceo_video?.document_url || null,
      });
    } catch (error) {
      console.error("Error fetching organization:", error);
      toast.error("Error fetching organization data");
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (isEdit) fetchOrganization();
  }, [isEdit, fetchOrganization]);

  const setField = <K extends keyof OrganizationFormData>(
    key: K,
    value: OrganizationFormData[K]
  ) => setFormData((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Organization name is required";
    if (!formData.domain.trim()) newErrors.domain = "Main domain is required";
    else if (!domainRegex.test(formData.domain.trim()))
      newErrors.domain = "Please enter a valid main domain (e.g., example.com)";
    if (!formData.sub_domain.trim())
      newErrors.sub_domain = "Sub domain is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error("Please fix the highlighted errors");
      return;
    }
    if (!canEdit) {
      toast.error(
        `You do not have permission to ${isEdit ? "edit" : "create"} organizations`
      );
      return;
    }

    setIsSubmitting(true);

    const fd = new FormData();
    fd.append("organization[name]", formData.name);
    fd.append("organization[description]", formData.description);
    fd.append("organization[domain]", formData.domain);
    fd.append("organization[sub_domain]", formData.sub_domain);
    fd.append("organization[front_domain]", formData.front_domain);
    fd.append("organization[front_subdomain]", formData.front_subdomain);
    if (formData.country_id && formData.country_id !== "none") {
      fd.append("organization[country_id]", formData.country_id);
    }
    fd.append("organization[active]", formData.active.toString());
    fd.append(
      "organization[other_config][patm_bc_linked]",
      patmBcLinked.toString()
    );

    if (formData.logo) fd.append("organization[logo]", formData.logo);
    if (formData.powered_by_logo) {
      fd.append("organization[powered_by_logo]", formData.powered_by_logo);
    }

    const appendParagraphs = (key: string, list: ParagraphItem[]) =>
      list.forEach((item, index) => {
        fd.append(
          `organization[other_config][${key}][description][${index}][text]`,
          item.description
        );
        fd.append(
          `organization[other_config][${key}][description][${index}][bold]`,
          item.active.toString()
        );
      });
    appendParagraphs("welcome", welcomeDescriptions);
    appendParagraphs("vision", visionList);
    appendParagraphs("mission", missionList);

    fd.append("organization[other_config][ceo_info][name]", ceoInfo.name);
    fd.append("organization[other_config][ceo_info][designation]", "CEO");
    fd.append(
      "organization[other_config][ceo_info][description]",
      ceoInfo.description
    );
    fd.append(
      "organization[other_config][ceo_info][photo_relation]",
      "CEOPhoto"
    );
    fd.append(
      "organization[other_config][ceo_info][video_relation]",
      "CEOVideo"
    );
    if (ceoInfo.photo) fd.append("organization[ceo_photo]", ceoInfo.photo);
    if (ceoInfo.video) fd.append("organization[ceo_video]", ceoInfo.video);

    // Modules & permissions (create only), same JSON structure as lock_module_picker
    // Create: send the selection if any.
    // Edit: always send the full current selection so the backend replaces the
    // previous configuration; an empty value means "remove all modules".
    if (lockModuleSelections && lockModuleSelections.length > 0) {
      appendNested(
        fd,
        "organization[lock_module_selections]",
        lockModuleSelections
      );
    } else if (isEdit && lockModuleSelections) {
      fd.append("organization[lock_module_selections]", "");
    }

    try {
      const response = await fetch(
        getFullUrl(
          isEdit ? `/organizations/${id}.json` : "/organizations.json"
        ),
        {
          method: isEdit ? "PUT" : "POST",
          headers: { Authorization: getAuthHeader() },
          body: fd,
        }
      );
      if (response.ok) {
        toast.success(
          `Organization ${isEdit ? "updated" : "created"} successfully`
        );
        goBack();
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast.error(
          errorData.message ||
            `Failed to ${isEdit ? "update" : "create"} organization`
        );
      }
    } catch (error) {
      console.error("Error saving organization:", error);
      toast.error(`Error ${isEdit ? "updating" : "creating"} organization`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoChange =
    (
      fileKey: "logo" | "powered_by_logo",
      urlKey: "logoUrl" | "poweredByLogoUrl"
    ) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setFormData((prev) => ({
          ...prev,
          [fileKey]: file,
          [urlKey]: URL.createObjectURL(file),
        }));
      }
    };

  const handleCeoFile =
    (kind: "photo" | "video") => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      setCeoInfo((prev) =>
        kind === "photo"
          ? {
              ...prev,
              photo: file,
              photoPreviewUrl: file ? URL.createObjectURL(file) : null,
            }
          : {
              ...prev,
              video: file,
              videoUrl: file ? URL.createObjectURL(file) : null,
            }
      );
    };

  const disabled = isSubmitting;
  const asterisk = {
    "& .MuiFormLabel-asterisk": { color: "var(--color-primary)" },
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="p-6 space-y-6">
        <div>
          <nav className="text-xs text-gray-500 mb-2">
            <button type="button" onClick={goBack} className="hover:text-brand">
              Accounts
            </button>
            <span className="mx-1">/</span>
            <span>Organizations</span>
            <span className="mx-1">/</span>
            <span className="text-gray-900">{isEdit ? "Edit" : "Add"}</span>
          </nav>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={goBack}
              className="h-9 w-9 p-0"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {isEdit ? "Edit Organization" : "Add New Organization"}
              </h1>
              <p className="text-sm text-gray-500">
                {isEdit
                  ? "Update the details, branding and profile of this organization."
                  : "Fill in the details below to set up a new organization."}
              </p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24 gap-3 bg-white rounded-xl border border-gray-200">
            <Loader2 className="w-8 h-8 animate-spin text-brand" />
            <span className="text-gray-600">Loading organization data...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Basic Information */}
            <SectionCard
              icon={Building2}
              title="Basic Information"
              description="Name, country and status of the organization"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Organization Name"
                  placeholder="Enter organization name"
                  value={formData.name}
                  onChange={(e) => {
                    setField("name", e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  fullWidth
                  required
                  variant="outlined"
                  InputLabelProps={{ shrink: true, sx: asterisk }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                  error={!!errors.name}
                  helperText={errors.name}
                />
                <FormControl fullWidth variant="outlined">
                  <InputLabel shrink>Country</InputLabel>
                  <MuiSelect
                    value={formData.country_id}
                    onChange={(e) =>
                      setField("country_id", e.target.value as string)
                    }
                    label="Country"
                    displayEmpty
                    MenuProps={selectMenuProps}
                    sx={fieldStyles}
                    disabled={disabled}
                  >
                    <MenuItem value="">
                      <em>Select Country</em>
                    </MenuItem>
                    {countries.map((c) => (
                      <MenuItem key={c.id} value={c.id.toString()}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </MuiSelect>
                </FormControl>
              </div>

              <div className="mt-6">
                <TextField
                  label="Description"
                  placeholder="Enter organization description"
                  value={formData.description}
                  onChange={(e) => setField("description", e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  variant="outlined"
                  sx={multilineSx}
                  InputProps={{ sx: fieldStyles }}
                  InputLabelProps={{ shrink: true }}
                  disabled={disabled}
                />
              </div>

              <div className="mt-6 space-y-4">
                <ToggleRow
                  title="Status"
                  description="Set whether this organization is active or inactive"
                >
                  <Switch
                    checked={formData.active}
                    onCheckedChange={(checked) => setField("active", checked)}
                    disabled={disabled}
                  />
                  <Badge variant={formData.active ? "default" : "secondary"}>
                    {formData.active ? "Active" : "Inactive"}
                  </Badge>
                </ToggleRow>

                <ToggleRow
                  title="Sync Business Compass to PATM"
                  description="Enable synchronization between Business Compass and PATM"
                >
                  <Switch
                    checked={patmBcLinked}
                    onCheckedChange={setPatmBcLinked}
                    disabled={disabled}
                  />
                </ToggleRow>
              </div>
            </SectionCard>

            {/* Domain Configuration */}
            <SectionCard
              icon={Globe}
              title="Domain Configuration"
              description="Main and frontend domains used by this organization"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Main Domain"
                  placeholder="example.com"
                  value={formData.domain}
                  onChange={(e) => {
                    const val = e.target.value;
                    setField("domain", val);
                    if (domainRegex.test(val.trim()))
                      setErrors((p) => ({ ...p, domain: "" }));
                  }}
                  fullWidth
                  required
                  variant="outlined"
                  InputLabelProps={{ shrink: true, sx: asterisk }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                  error={!!errors.domain}
                  helperText={
                    errors.domain || "Enter a valid domain (e.g., example.com)"
                  }
                />
                <TextField
                  label="Sub Domain"
                  placeholder="app.example.com"
                  value={formData.sub_domain}
                  onChange={(e) => {
                    setField("sub_domain", e.target.value);
                    setErrors((p) => ({ ...p, sub_domain: "" }));
                  }}
                  fullWidth
                  required
                  variant="outlined"
                  InputLabelProps={{ shrink: true, sx: asterisk }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                  error={!!errors.sub_domain}
                  helperText={
                    errors.sub_domain ||
                    "Enter subdomain (e.g., app.example.com)"
                  }
                />
                <TextField
                  label="Frontend Domain"
                  placeholder="www.example.com"
                  value={formData.front_domain}
                  onChange={(e) => setField("front_domain", e.target.value)}
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                  helperText="Enter frontend domain (e.g., www.example.com)"
                />
                <TextField
                  label="Frontend Subdomain"
                  placeholder="portal.example.com"
                  value={formData.front_subdomain}
                  onChange={(e) => setField("front_subdomain", e.target.value)}
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                  helperText="Enter frontend subdomain (e.g., portal.example.com)"
                />
              </div>
            </SectionCard>

            {/* Logo Upload */}
            <SectionCard
              icon={ImageIcon}
              title="Branding"
              description="Organization logo and powered-by logo"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <LogoField
                  disabled={disabled}
                  label="Organization Logo"
                  url={formData.logoUrl}
                  onChange={handleLogoChange("logo", "logoUrl")}
                  onRemove={() =>
                    setFormData((p) => ({ ...p, logo: null, logoUrl: null }))
                  }
                />
                <LogoField
                  disabled={disabled}
                  label="Powered By Logo"
                  url={formData.poweredByLogoUrl}
                  onChange={handleLogoChange(
                    "powered_by_logo",
                    "poweredByLogoUrl"
                  )}
                  onRemove={() =>
                    setFormData((p) => ({
                      ...p,
                      powered_by_logo: null,
                      poweredByLogoUrl: null,
                    }))
                  }
                />
              </div>
              <div className="bg-brand-selected border border-brand-light rounded-lg p-4 mt-4 flex items-start gap-3">
                <ImageIcon className="w-4 h-4 mt-0.5 text-brand shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-900">
                    Upload Guidelines
                  </p>
                  <p className="text-xs text-gray-600">
                    Recommended formats: PNG, JPG, SVG • Max size: 2MB • Min
                    dimensions: 200x200px
                  </p>
                </div>
              </div>
            </SectionCard>

            <ParagraphSection
              icon={Quote}
              title="Welcome Description"
              description="Greeting text shown to users of this organization"
              addLabel="+ Add Description"
              placeholder="Enter welcome description"
              items={welcomeDescriptions}
              setItems={setWelcomeDescriptions}
              disabled={disabled}
            />
            <ParagraphSection
              icon={Telescope}
              title="Vision"
              description="Where the organization is headed"
              addLabel="+ Add Vision"
              placeholder="Enter vision description"
              items={visionList}
              setItems={setVisionList}
              disabled={disabled}
            />
            <ParagraphSection
              icon={Target}
              title="Mission"
              description="What the organization sets out to do"
              addLabel="+ Add Mission"
              placeholder="Enter mission description"
              items={missionList}
              setItems={setMissionList}
              disabled={disabled}
            />

            {/* CEO Info */}
            <SectionCard
              icon={UserRound}
              title="CEO Info"
              description="Leadership message shown on the welcome screen"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Name"
                  placeholder="Enter CEO name"
                  value={ceoInfo.name}
                  onChange={(e) =>
                    setCeoInfo((p) => ({ ...p, name: e.target.value }))
                  }
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ sx: fieldStyles }}
                  disabled={disabled}
                />
                <TextField
                  label="Designation"
                  value="CEO"
                  fullWidth
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ sx: fieldStyles }}
                  disabled
                />
              </div>
              <div className="mt-6">
                <TextField
                  label="Description"
                  placeholder="Enter CEO description"
                  value={ceoInfo.description}
                  onChange={(e) =>
                    setCeoInfo((p) => ({ ...p, description: e.target.value }))
                  }
                  fullWidth
                  multiline
                  rows={3}
                  variant="outlined"
                  sx={multilineSx}
                  InputProps={{ sx: fieldStyles }}
                  InputLabelProps={{ shrink: true }}
                  disabled={disabled}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <MediaUploadField
                  label="Photo"
                  kind="image"
                  url={ceoInfo.photoPreviewUrl}
                  fileName={ceoInfo.photo?.name}
                  onChange={handleCeoFile("photo")}
                  onRemove={() =>
                    setCeoInfo((p) => ({
                      ...p,
                      photo: null,
                      photoPreviewUrl: null,
                    }))
                  }
                  disabled={disabled}
                />
                <MediaUploadField
                  label="Video"
                  kind="video"
                  url={ceoInfo.videoUrl}
                  fileName={ceoInfo.video?.name}
                  onChange={handleCeoFile("video")}
                  onRemove={() =>
                    setCeoInfo((p) => ({ ...p, video: null, videoUrl: null }))
                  }
                  disabled={disabled}
                />
              </div>
            </SectionCard>

            <SectionCard
              icon={ShieldCheck}
              title="Modules & Permissions"
              description="Manage modules, functions and actions this organization can access."
            >
              <LockModulePicker
                key={id || "new"}
                organizationId={isEdit ? id : undefined}
                disabled={disabled}
                onChange={setLockModuleSelections}
              />
            </SectionCard>
          </div>
        )}

        <div className="">
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-3 ml-auto">
              <Button
                variant="outline"
                onClick={goBack}
                className="px-6"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || isLoading || !canEdit}
                className="bg-brand hover:bg-brand-hover text-white px-6"
              >
                {isSubmitting
                  ? isEdit
                    ? "Updating..."
                    : "Creating..."
                  : isEdit
                    ? "Update Organization"
                    : "Create Organization"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationFormPage;
