export interface Person {
    _id: string;
    firstName: string;
    lastName: string;
    username: string;
    profilePicture?: string;
}

export interface FoundPerson extends Person {
    bio?: string;
    isFollowing: boolean;
    isRequested: boolean;
}

export interface Me {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    profilePicture?: string;
    bio?: string;
    isPrivate: boolean;
    followers: number;
    following: number;
}

export interface Post {
    _id: string;
    user: Person | null;
    content: string;
    createdAt: string;
    updatedAt: string;
    likesCount: number;
    isLiked: boolean;
}

export interface Comment {
    _id: string;
    user: Person | null;
    content: string;
    parent_id: string | null;
    createdAt: string;
    replies: Comment[];
}

export interface Notification {
    notification_id: string;
    sender_id: Person | null;
    type: "follow" | "comment" | "reply" | "like";
    target_id: string;
    is_seen: boolean;
    created_at: string;
}

export interface FollowRequest {
    _id: string;
    requester: Person | null;
}
