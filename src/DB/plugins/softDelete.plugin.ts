import type { Query, Schema, UpdateQuery } from "mongoose";

export interface ISoftDelete {
    deleted_at: Date | null;
}

// Adds deleted_at and hides soft-deleted documents from every active query.
// To reach deleted documents on purpose, put deleted_at in the filter.
export const softDeletePlugin = (schema: Schema<any>): void => {
    schema.add({
        deleted_at: {
            type: Date,
            default: null
        }
    });

    // findById, exists and findByIdAndUpdate also run these hooks
    schema.pre(
        [
            "find",
            "findOne",
            "findOneAndUpdate",
            "updateOne",
            "updateMany",
            "countDocuments"
        ],
        function (this: Query<any, any>) {
            if (!("deleted_at" in this.getFilter())) {
                this.where({ deleted_at: null });
            }
        }
    );
};

// Returns the deletion date if this update is a soft delete, otherwise null
export const getSoftDeleteDate = (query: Query<any, any>): Date | null => {
    const update = query.getUpdate() as UpdateQuery<ISoftDelete> | null;

    return update?.$set?.deleted_at ?? update?.deleted_at ?? null;
};
