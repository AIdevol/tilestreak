import { IHabitRepository } from '../domain/repositories/habit-repository.interface';
import { AsyncStorageHabitRepository } from '../../infrastructure/repositories/async-storage-habit.repository';
import { GetHabitsUseCase } from '../use-cases/get-habits.use-case';
import { ToggleHabitDayUseCase } from '../use-cases/toggle-habit-day.use-case';
import { CreateHabitUseCase } from '../use-cases/create-habit.use-case';
import { ArchiveHabitUseCase } from '../use-cases/archive-habit.use-case';
import { ReorderHabitsUseCase } from '../use-cases/reorder-habits.use-case';
import { UpdateHabitUseCase } from '../use-cases/update-habit.use-case';

class DependencyContainer {
  private static instance: DependencyContainer;

  public readonly habitRepository: IHabitRepository;
  public readonly getHabitsUseCase: GetHabitsUseCase;
  public readonly toggleHabitDayUseCase: ToggleHabitDayUseCase;
  public readonly createHabitUseCase: CreateHabitUseCase;
  public readonly updateHabitUseCase: UpdateHabitUseCase;
  public readonly archiveHabitUseCase: ArchiveHabitUseCase;
  public readonly reorderHabitsUseCase: ReorderHabitsUseCase;

  private constructor() {
    this.habitRepository = new AsyncStorageHabitRepository();
    this.getHabitsUseCase = new GetHabitsUseCase(this.habitRepository);
    this.toggleHabitDayUseCase = new ToggleHabitDayUseCase(this.habitRepository);
    this.createHabitUseCase = new CreateHabitUseCase(this.habitRepository);
    this.updateHabitUseCase = new UpdateHabitUseCase(this.habitRepository);
    this.archiveHabitUseCase = new ArchiveHabitUseCase(this.habitRepository);
    this.reorderHabitsUseCase = new ReorderHabitsUseCase(this.habitRepository);
  }

  public static getInstance(): DependencyContainer {
    if (!DependencyContainer.instance) {
      DependencyContainer.instance = new DependencyContainer();
    }
    return DependencyContainer.instance;
  }
}

export const container = DependencyContainer.getInstance();
