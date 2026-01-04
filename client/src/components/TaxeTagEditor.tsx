import {
    Box,
    Chip,
    IconButton,
    Popover,
    Stack,
    TextField,
    Button,
    Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useState } from "react";
import { Taxe } from "../types/PricingModel";

interface Props {
    value: Taxe[];
    onChange: (taxes: Taxe[]) => void;
}

export const TaxeTagEditor = ({ value, onChange }: Props) => {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [draft, setDraft] = useState<Taxe>({
        name: "",
        fixed_price: null,
        ratio_price: null,
    });

    const openEditor = (index: number | null, anchor: HTMLElement) => {
        setEditingIndex(index);
        setDraft(index !== null ? value[index] : { name: "" });
        setAnchorEl(anchor);
    };

    const closeEditor = () => {
        setAnchorEl(null);
        setEditingIndex(null);
    };

    const save = () => {
        const updated = [...value];

        if (editingIndex === null) {
            updated.push(draft);
        } else {
            updated[editingIndex] = draft;
        }

        onChange(updated);
        closeEditor();
    };

    const remove = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    return (
        <Box
            sx={{
                border: "1px solid",
                borderColor: "grey.400",
                borderRadius: 1,
                p: 1,
                mb: 1,
                mt: 0.25,
                position: "relative",
            }}
        >
            {/* Label on top */}
            <Typography
                variant="caption"
                sx={{
                    p: 0,
                    position: "absolute",
                    top: -10,
                    left: 12,
                    bgcolor: "background.paper",
                    px: 1,
                    color: 'grey.600'
                }}
            >
                Taxes
            </Typography>

            {/* Chips & add button */}
            <Stack direction="row" spacing={1} flexWrap="wrap">
                {value?.map((taxe, index) => (
                    <Chip
                        key={index}
                        label={taxe.name}
                        onClick={(e) => openEditor(index, e.currentTarget)}
                        onDelete={() => remove(index)}
                    />
                ))}

                <IconButton
                    size="small"
                    onClick={(e) => openEditor(null, e.currentTarget)}
                >
                    <AddIcon />
                </IconButton>
            </Stack>

            {/* Popover editor */}
            <Popover
                open={Boolean(anchorEl)}
                anchorEl={anchorEl}
                onClose={closeEditor}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
            >
                <Box p={2} width={280}>
                    <Stack spacing={2}>
                        <TextField
                            label="Name"
                            value={draft.name}
                            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                            required
                        />

                        <TextField
                            label="Licence Number"
                            value={draft.licenceNumber ?? ""}
                            onChange={(e) =>
                                setDraft({ ...draft, licenceNumber: e.target.value })
                            }
                        />

                        <TextField
                            label="Fixed Price"
                            type="number"
                            value={draft.fixed_price ?? ""}
                            onChange={(e) =>
                                setDraft({
                                    ...draft,
                                    fixed_price: e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                })
                            }
                        />

                        <TextField
                            label="Ratio Price"
                            type="number"
                            value={draft.ratio_price ?? ""}
                            onChange={(e) =>
                                setDraft({
                                    ...draft,
                                    ratio_price: e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                })
                            }
                        />

                        <Button
                            variant="contained"
                            onClick={save}
                            disabled={!draft.name}
                        >
                            Save
                        </Button>
                    </Stack>
                </Box>
            </Popover>
        </Box>
    );
};
