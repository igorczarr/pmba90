CREATE TYPE "public"."user_role" AS ENUM('candidate', 'admin', 'reviewer');--> statement-breakpoint
CREATE TYPE "public"."annulled_policy" AS ENUM('award_all', 'exclude');--> statement-breakpoint
CREATE TYPE "public"."competition_version_status" AS ENUM('historical', 'active', 'draft');--> statement-breakpoint
CREATE TYPE "public"."syllabus_area" AS ENUM('general', 'specific');--> statement-breakpoint
CREATE TYPE "public"."answer_key_status" AS ENUM('preliminary', 'definitive', 'rectified', 'annulled_award_all', 'annulled_removed');--> statement-breakpoint
CREATE TYPE "public"."command_type" AS ENUM('correct', 'incorrect', 'except', 'inference', 'hypothetical_case', 'association', 'complete', 'judge');--> statement-breakpoint
CREATE TYPE "public"."option_letter" AS ENUM('A', 'B', 'C', 'D', 'E');--> statement-breakpoint
CREATE TYPE "public"."origin_type" AS ENUM('official', 'licensed', 'user_archive', 'ai_generated');--> statement-breakpoint
CREATE TYPE "public"."question_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."validation_level" AS ENUM('A', 'B', 'C');--> statement-breakpoint
CREATE TYPE "public"."attempt_mode" AS ENUM('practice', 'diagnostic', 'exam', 'review');--> statement-breakpoint
CREATE TYPE "public"."attempt_status" AS ENUM('in_progress', 'submitted', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."exam_type" AS ENUM('historical', 'diagnostic', 'custom', 'error_recovery', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."error_code" AS ENUM('E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9');--> statement-breakpoint
CREATE TYPE "public"."fsrs_state" AS ENUM('new', 'learning', 'review', 'relearning');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" "user_role" DEFAULT 'candidate' NOT NULL,
	"study_profile" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competition_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competition_id" uuid NOT NULL,
	"code" text NOT NULL,
	"status" "competition_version_status" DEFAULT 'historical' NOT NULL,
	"board_name" text,
	"exam_date" date,
	"published_at" date,
	"total_questions" integer NOT NULL,
	"general_questions" integer NOT NULL,
	"specific_questions" integer NOT NULL,
	"options_count" integer DEFAULT 5 NOT NULL,
	"duration_minutes" integer DEFAULT 270 NOT NULL,
	"min_passing_score" numeric(6, 2) DEFAULT '60.00' NOT NULL,
	"source_url" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"agency" text NOT NULL,
	"role_title" text NOT NULL,
	"state_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "competitions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "scoring_rulesets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competition_version_id" uuid NOT NULL,
	"name" text NOT NULL,
	"points_per_general" numeric(6, 2) DEFAULT '1.25' NOT NULL,
	"points_per_specific" numeric(6, 2) DEFAULT '1.25' NOT NULL,
	"wrong_answer_penalty" numeric(6, 2) DEFAULT '0.00' NOT NULL,
	"blank_answer_penalty" numeric(6, 2) DEFAULT '0.00' NOT NULL,
	"annulled_policy" "annulled_policy" DEFAULT 'award_all' NOT NULL,
	"subject_minimums" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subtopic_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"mastery_min_sample" integer DEFAULT 20 NOT NULL,
	"mastery_min_accuracy" numeric(4, 2) DEFAULT '0.80' NOT NULL,
	CONSTRAINT "skills_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competition_version_id" uuid NOT NULL,
	"area" "syllabus_area" NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"expected_questions_count" integer
);
--> statement-breakpoint
CREATE TABLE "subtopics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_answer_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_version_id" uuid NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"status" "answer_key_status" DEFAULT 'definitive' NOT NULL,
	"correct_letter" "option_letter",
	"official_reason" text,
	"is_current" boolean DEFAULT true NOT NULL,
	"effective_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_version_id" uuid NOT NULL,
	"letter" "option_letter" NOT NULL,
	"text" text NOT NULL,
	"distractor_analysis" text,
	"display_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_skill_map" (
	"question_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT true NOT NULL,
	CONSTRAINT "question_skill_map_question_id_skill_id_pk" PRIMARY KEY("question_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "question_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"origin_type" "origin_type" NOT NULL,
	"title" text NOT NULL,
	"board_name" text,
	"exam_year" integer,
	"document_filename" text,
	"source_url" text,
	"license_notes" text,
	"validation_level" "validation_level" DEFAULT 'C' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"is_current" boolean DEFAULT true NOT NULL,
	"context_text" text,
	"stem" text NOT NULL,
	"source_page" integer,
	"objective_explanation" text NOT NULL,
	"deep_explanation" text,
	"conceptual_foundation" text,
	"legal_foundation" text,
	"resolution_strategy" text,
	"trap_analysis" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_code" text,
	"source_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"origin_type" "origin_type" NOT NULL,
	"board_name" text,
	"exam_year" integer,
	"question_number" integer,
	"question_type" text DEFAULT 'conceitual' NOT NULL,
	"command_type" "command_type" DEFAULT 'correct' NOT NULL,
	"editorial_difficulty" smallint DEFAULT 3 NOT NULL,
	"expected_seconds" integer DEFAULT 150 NOT NULL,
	"validation_level" "validation_level" DEFAULT 'C' NOT NULL,
	"status" "question_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_external_code_unique" UNIQUE("external_code")
);
--> statement-breakpoint
CREATE TABLE "attempt_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"question_id" uuid NOT NULL,
	"question_version_id" uuid NOT NULL,
	"answer_key_id" uuid NOT NULL,
	"selected_letter" "option_letter",
	"is_correct" boolean NOT NULL,
	"is_first_seen" boolean NOT NULL,
	"attempt_number_for_question" integer DEFAULT 1 NOT NULL,
	"confidence_level" smallint NOT NULL,
	"duration_seconds" integer DEFAULT 0 NOT NULL,
	"flagged_for_review" boolean DEFAULT false NOT NULL,
	"answered_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"examination_id" uuid,
	"mode" "attempt_mode" NOT NULL,
	"status" "attempt_status" DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"elapsed_seconds" integer DEFAULT 0 NOT NULL,
	"result_snapshot" jsonb
);
--> statement-breakpoint
CREATE TABLE "examination_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"examination_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"question_version_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"weight" numeric(6, 2) DEFAULT '1.25' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "examinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competition_version_id" uuid NOT NULL,
	"scoring_ruleset_id" uuid NOT NULL,
	"created_by_user_id" text,
	"title" text NOT NULL,
	"exam_type" "exam_type" NOT NULL,
	"duration_minutes" integer DEFAULT 270 NOT NULL,
	"is_official_template" boolean DEFAULT false NOT NULL,
	"config" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "error_diagnoses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"response_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"error_code" "error_code" NOT NULL,
	"is_primary" boolean DEFAULT true NOT NULL,
	"is_auto_suggested" boolean DEFAULT true NOT NULL,
	"confirmed_by_user" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_state_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"response_id" uuid NOT NULL,
	"fsrs_rating" smallint NOT NULL,
	"was_unseen_question" boolean NOT NULL,
	"previous_stability" double precision NOT NULL,
	"new_stability" double precision NOT NULL,
	"previous_due_at" timestamp with time zone NOT NULL,
	"new_due_at" timestamp with time zone NOT NULL,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_states" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"fsrs_state" "fsrs_state" DEFAULT 'new' NOT NULL,
	"stability" double precision DEFAULT 0 NOT NULL,
	"difficulty" double precision DEFAULT 0 NOT NULL,
	"learning_step" integer DEFAULT 0 NOT NULL,
	"elapsed_days" integer DEFAULT 0 NOT NULL,
	"scheduled_days" integer DEFAULT 0 NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"due_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_review_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competition_versions" ADD CONSTRAINT "competition_versions_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scoring_rulesets" ADD CONSTRAINT "scoring_rulesets_competition_version_id_competition_versions_id_fk" FOREIGN KEY ("competition_version_id") REFERENCES "public"."competition_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skills" ADD CONSTRAINT "skills_subtopic_id_subtopics_id_fk" FOREIGN KEY ("subtopic_id") REFERENCES "public"."subtopics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_competition_version_id_competition_versions_id_fk" FOREIGN KEY ("competition_version_id") REFERENCES "public"."competition_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subtopics" ADD CONSTRAINT "subtopics_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_answer_keys" ADD CONSTRAINT "question_answer_keys_question_version_id_question_versions_id_fk" FOREIGN KEY ("question_version_id") REFERENCES "public"."question_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_version_id_question_versions_id_fk" FOREIGN KEY ("question_version_id") REFERENCES "public"."question_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_skill_map" ADD CONSTRAINT "question_skill_map_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_skill_map" ADD CONSTRAINT "question_skill_map_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_versions" ADD CONSTRAINT "question_versions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_source_id_question_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."question_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_question_version_id_question_versions_id_fk" FOREIGN KEY ("question_version_id") REFERENCES "public"."question_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_answer_key_id_question_answer_keys_id_fk" FOREIGN KEY ("answer_key_id") REFERENCES "public"."question_answer_keys"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_examination_id_examinations_id_fk" FOREIGN KEY ("examination_id") REFERENCES "public"."examinations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_items" ADD CONSTRAINT "examination_items_examination_id_examinations_id_fk" FOREIGN KEY ("examination_id") REFERENCES "public"."examinations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_items" ADD CONSTRAINT "examination_items_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_items" ADD CONSTRAINT "examination_items_question_version_id_question_versions_id_fk" FOREIGN KEY ("question_version_id") REFERENCES "public"."question_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_competition_version_id_competition_versions_id_fk" FOREIGN KEY ("competition_version_id") REFERENCES "public"."competition_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_scoring_ruleset_id_scoring_rulesets_id_fk" FOREIGN KEY ("scoring_ruleset_id") REFERENCES "public"."scoring_rulesets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "error_diagnoses" ADD CONSTRAINT "error_diagnoses_response_id_attempt_responses_id_fk" FOREIGN KEY ("response_id") REFERENCES "public"."attempt_responses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "error_diagnoses" ADD CONSTRAINT "error_diagnoses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_events" ADD CONSTRAINT "review_events_review_state_id_review_states_id_fk" FOREIGN KEY ("review_state_id") REFERENCES "public"."review_states"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_events" ADD CONSTRAINT "review_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_events" ADD CONSTRAINT "review_events_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_events" ADD CONSTRAINT "review_events_response_id_attempt_responses_id_fk" FOREIGN KEY ("response_id") REFERENCES "public"."attempt_responses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_states" ADD CONSTRAINT "review_states_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_states" ADD CONSTRAINT "review_states_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "competition_versions_comp_code_uidx" ON "competition_versions" USING btree ("competition_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_version_slug_uidx" ON "subjects" USING btree ("competition_version_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "subtopics_topic_slug_uidx" ON "subtopics" USING btree ("topic_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "topics_subject_slug_uidx" ON "topics" USING btree ("subject_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "question_answer_keys_qv_ver_uidx" ON "question_answer_keys" USING btree ("question_version_id","version_number");--> statement-breakpoint
CREATE UNIQUE INDEX "question_options_qv_letter_uidx" ON "question_options" USING btree ("question_version_id","letter");--> statement-breakpoint
CREATE UNIQUE INDEX "question_versions_q_ver_uidx" ON "question_versions" USING btree ("question_id","version_number");--> statement-breakpoint
CREATE INDEX "attempt_responses_user_q_idx" ON "attempt_responses" USING btree ("user_id","question_id");--> statement-breakpoint
CREATE INDEX "attempt_responses_user_unseen_idx" ON "attempt_responses" USING btree ("user_id","is_first_seen","answered_at");--> statement-breakpoint
CREATE INDEX "attempt_responses_attempt_q_idx" ON "attempt_responses" USING btree ("attempt_id","question_id");--> statement-breakpoint
CREATE INDEX "attempts_user_mode_idx" ON "attempts" USING btree ("user_id","mode");--> statement-breakpoint
CREATE INDEX "error_diagnoses_user_code_idx" ON "error_diagnoses" USING btree ("user_id","error_code");--> statement-breakpoint
CREATE INDEX "error_diagnoses_response_idx" ON "error_diagnoses" USING btree ("response_id");--> statement-breakpoint
CREATE INDEX "review_events_user_skill_idx" ON "review_events" USING btree ("user_id","skill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "review_states_user_skill_uidx" ON "review_states" USING btree ("user_id","skill_id");--> statement-breakpoint
CREATE INDEX "review_states_user_due_idx" ON "review_states" USING btree ("user_id","due_at");