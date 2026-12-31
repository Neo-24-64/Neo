#include "PortSoleilGameMode.h"

#include "Components/BoxComponent.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/PlayerController.h"
#include "UObject/ConstructorHelpers.h"
#include "PortSoleilCharacter.h"
#include "PortSoleilDrone.h"
#include "PortSoleilHUD.h"
#include "PortSoleilNPC.h"
#include "PortSoleilVehicle.h"

APortSoleilGameMode::APortSoleilGameMode()
{
	DefaultPawnClass = APortSoleilCharacter::StaticClass();
	HUDClass = APortSoleilHUD::StaticClass();
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
	if (CubeAsset.Succeeded())
	{
		CubeMesh = CubeAsset.Object;
	}
}

void APortSoleilGameMode::BeginPlay()
{
	Super::BeginPlay();
	BuildWorld();
	SpawnPlayer();
	SpawnEntities();
}

AActor* APortSoleilGameMode::SpawnBox(FVector Location, FVector Size, bool bCollision)
{
	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	AActor* Actor = GetWorld()->SpawnActor<AActor>(AActor::StaticClass(), Location, FRotator::ZeroRotator, Params);
	USceneComponent* Root = NewObject<USceneComponent>(Actor, TEXT("Root"));
	Actor->SetRootComponent(Root);
	Root->RegisterComponent();
	UStaticMeshComponent* Mesh = NewObject<UStaticMeshComponent>(Actor, TEXT("BoxMesh"));
	Mesh->SetupAttachment(Root);
	Mesh->SetStaticMesh(CubeMesh);
	Mesh->SetRelativeScale3D(Size / 100.0f);
	Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Mesh->RegisterComponent();
	Actor->AddInstanceComponent(Mesh);
	if (bCollision)
	{
		UBoxComponent* Collision = NewObject<UBoxComponent>(Actor, TEXT("BoxCollision"));
		Collision->SetupAttachment(Root);
		Collision->SetBoxExtent(Size * 0.5f);
		Collision->SetCollisionProfileName(TEXT("BlockAll"));
		Collision->RegisterComponent();
		Actor->AddInstanceComponent(Collision);
	}
	return Actor;
}

void APortSoleilGameMode::BuildWorld()
{
	SpawnBox(FVector(0.0f, 0.0f, -10.0f), FVector(56000.0f, 56000.0f, 20.0f), true);
	SpawnBox(FVector(-33000.0f, 0.0f, 5.0f), FVector(22000.0f, 62000.0f, 2.0f), false);
	SpawnBox(FVector(-21100.0f, 0.0f, 6.0f), FVector(3800.0f, 62000.0f, 2.0f), false);
	SpawnBox(FVector(-22250.0f, 0.0f, 200.0f), FVector(3500.0f, 62000.0f, 400.0f), true);
	for (float X : {-8000.0f, 0.0f, 8000.0f, 16000.0f})
	{
		SpawnBox(FVector(X, 0.0f, 5.0f), FVector(1800.0f, 56000.0f, 2.0f), false);
		SpawnBox(FVector(X, 0.0f, 7.0f), FVector(1200.0f, 56000.0f, 2.0f), false);
	}
	for (float Y : {-12000.0f, -4000.0f, 4000.0f, 12000.0f, 20000.0f})
	{
		SpawnBox(FVector(0.0f, Y, 5.0f), FVector(56000.0f, 1800.0f, 2.0f), false);
		SpawnBox(FVector(0.0f, Y, 7.0f), FVector(56000.0f, 1200.0f, 2.0f), false);
	}

	auto Building = [this](const FVector& Center, const FVector& Size)
	{
		const float Width = Size.X;
		const float Depth = Size.Y;
		const float Height = Size.Z;
		SpawnBox(Center + FVector(0.0f, -Depth * 0.5f, Height * 0.5f), FVector(Width, 40.0f, Height), true);
		SpawnBox(Center + FVector(-Width * 0.5f, 0.0f, Height * 0.5f), FVector(40.0f, Depth, Height), true);
		SpawnBox(Center + FVector(Width * 0.5f, 0.0f, Height * 0.5f), FVector(40.0f, Depth, Height), true);
		const float SideWidth = (Width - 260.0f) * 0.5f;
		SpawnBox(Center + FVector(-Width * 0.5f + SideWidth * 0.5f, Depth * 0.5f, Height * 0.5f), FVector(SideWidth, 40.0f, Height), true);
		SpawnBox(Center + FVector(Width * 0.5f - SideWidth * 0.5f, Depth * 0.5f, Height * 0.5f), FVector(SideWidth, 40.0f, Height), true);
		SpawnBox(Center + FVector(0.0f, 0.0f, Height), FVector(Width + 50.0f, Depth + 50.0f, 30.0f), false);
	};

	Building(FVector(-16500.0f, 0.0f, 0.0f), FVector(3800.0f, 2800.0f, 1200.0f));
	Building(FVector(-14000.0f, 16000.0f, 0.0f), FVector(2400.0f, 1800.0f, 800.0f));
	Building(FVector(-4000.0f, 16000.0f, 0.0f), FVector(2800.0f, 2000.0f, 1000.0f));
	Building(FVector(-14000.0f, 24000.0f, 0.0f), FVector(2200.0f, 1600.0f, 700.0f));
	Building(FVector(4000.0f, 0.0f, 0.0f), FVector(2000.0f, 1800.0f, 2200.0f));
	Building(FVector(12000.0f, 0.0f, 0.0f), FVector(2200.0f, 2000.0f, 1600.0f));
	Building(FVector(4000.0f, 8000.0f, 0.0f), FVector(2400.0f, 2000.0f, 1800.0f));
	Building(FVector(12000.0f, 8000.0f, 0.0f), FVector(1800.0f, 1800.0f, 1200.0f));
	Building(FVector(21000.0f, 0.0f, 0.0f), FVector(2600.0f, 2200.0f, 1400.0f));
	Building(FVector(21000.0f, 8000.0f, 0.0f), FVector(2000.0f, 2000.0f, 1000.0f));
	Building(FVector(12000.0f, -8000.0f, 0.0f), FVector(2400.0f, 1800.0f, 1200.0f));
	Building(FVector(21000.0f, -8000.0f, 0.0f), FVector(2200.0f, 1800.0f, 900.0f));
	Building(FVector(4000.0f, 16000.0f, 0.0f), FVector(1800.0f, 1600.0f, 700.0f));
	Building(FVector(12000.0f, 16000.0f, 0.0f), FVector(2000.0f, 1600.0f, 800.0f));
	Building(FVector(4000.0f, 24000.0f, 0.0f), FVector(1800.0f, 1600.0f, 700.0f));
	Building(FVector(-4000.0f, 24000.0f, 0.0f), FVector(2200.0f, 1800.0f, 800.0f));
	Building(FVector(21000.0f, 16000.0f, 0.0f), FVector(2400.0f, 1800.0f, 1200.0f));
	Building(FVector(21000.0f, 24000.0f, 0.0f), FVector(2000.0f, 1800.0f, 1000.0f));
	Building(FVector(12000.0f, 24000.0f, 0.0f), FVector(2200.0f, 1800.0f, 900.0f));
	Building(FVector(-14000.0f, -20000.0f, 0.0f), FVector(2200.0f, 1600.0f, 700.0f));
	Building(FVector(-4000.0f, -22000.0f, 0.0f), FVector(2000.0f, 1600.0f, 800.0f));
	Building(FVector(4000.0f, -20000.0f, 0.0f), FVector(2400.0f, 1800.0f, 1000.0f));
	Building(FVector(12000.0f, -20000.0f, 0.0f), FVector(2000.0f, 1600.0f, 800.0f));
	Building(FVector(21000.0f, -20000.0f, 0.0f), FVector(1800.0f, 1600.0f, 700.0f));
	Building(FVector(21000.0f, -16000.0f, 0.0f), FVector(1800.0f, 1600.0f, 700.0f));

	for (const FVector& Crate : {FVector(-17700.0f, -800.0f, 70.0f), FVector(-17100.0f, -500.0f, 70.0f), FVector(-15500.0f, 800.0f, 70.0f), FVector(4500.0f, 400.0f, 70.0f)})
	{
		SpawnBox(Crate, FVector(140.0f, 140.0f, 140.0f), true);
	}
	for (const FVector& Boat : {FVector(-27500.0f, -10000.0f, 20.0f), FVector(-28000.0f, 5000.0f, 20.0f), FVector(-30000.0f, 10500.0f, 20.0f)})
	{
		SpawnBox(Boat, FVector(320.0f, 700.0f, 70.0f), false);
		SpawnBox(Boat + FVector(0.0f, -50.0f, 100.0f), FVector(210.0f, 240.0f, 130.0f), false);
	}
}

APortSoleilCharacter* APortSoleilGameMode::SpawnPlayer()
{
	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	APortSoleilCharacter* Player = GetWorld()->SpawnActor<APortSoleilCharacter>(APortSoleilCharacter::StaticClass(), FVector(-16500.0f, 800.0f, 100.0f), FRotator::ZeroRotator, Params);
	if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
	{
		Controller->Possess(Player);
	}
	return Player;
}

APortSoleilNPC* APortSoleilGameMode::SpawnNPC(FVector Location, bool bPolice)
{
	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	APortSoleilNPC* NPC = GetWorld()->SpawnActor<APortSoleilNPC>(APortSoleilNPC::StaticClass(), Location, FRotator::ZeroRotator, Params);
	NPC->SetPolice(bPolice);
	return NPC;
}

APortSoleilVehicle* APortSoleilGameMode::SpawnVehicle(FVector Location, bool bAI, bool bPolice)
{
	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	APortSoleilVehicle* Vehicle = GetWorld()->SpawnActor<APortSoleilVehicle>(APortSoleilVehicle::StaticClass(), Location, FRotator::ZeroRotator, Params);
	if (bAI)
	{
		APortSoleilNPC* Driver = SpawnNPC(Location, bPolice);
		Driver->SetActorHiddenInGame(true);
		Driver->SetActorEnableCollision(false);
		Driver->SetActorTickEnabled(false);
		Vehicle->AIDriver = Driver;
	}
	return Vehicle;
}

void APortSoleilGameMode::SpawnEntities()
{
	for (const FVector& Position : {FVector(-16500.0f, -500.0f, 450.0f), FVector(-15400.0f, 400.0f, 520.0f), FVector(-17600.0f, 700.0f, 410.0f)})
	{
		GetWorld()->SpawnActor<APortSoleilDrone>(APortSoleilDrone::StaticClass(), Position, FRotator::ZeroRotator);
	}
	SpawnVehicle(FVector(-14500.0f, 900.0f, 100.0f), false);
	SpawnVehicle(FVector(-15100.0f, -800.0f, 100.0f), false);
	SpawnVehicle(FVector(-17800.0f, 1900.0f, 100.0f), false);
	SpawnVehicle(FVector(-15700.0f, 1800.0f, 100.0f), false);
	SpawnVehicle(FVector(0.0f, 4000.0f, 100.0f), true);
	SpawnVehicle(FVector(8000.0f, -4000.0f, 100.0f), true);
	SpawnVehicle(FVector(-8000.0f, 12000.0f, 100.0f), true);
	SpawnVehicle(FVector(16000.0f, 4000.0f, 100.0f), true);
	SpawnVehicle(FVector(8000.0f, 20000.0f, 100.0f), true);
	SpawnVehicle(FVector(0.0f, -4000.0f, 100.0f), true, true);
	SpawnVehicle(FVector(16000.0f, 12000.0f, 100.0f), true, true);
	SpawnVehicle(FVector(8000.0f, 4000.0f, 100.0f), false);
	SpawnVehicle(FVector(-8000.0f, -12000.0f, 100.0f), false);
	SpawnVehicle(FVector(16000.0f, -12000.0f, 100.0f), false);
	for (const FVector& Position : {FVector(-7500.0f, 3000.0f, 100.0f), FVector(-500.0f, 5000.0f, 100.0f), FVector(7500.0f, 3000.0f, 100.0f), FVector(15500.0f, 5000.0f, 100.0f), FVector(-7500.0f, 11000.0f, 100.0f), FVector(500.0f, 13000.0f, 100.0f), FVector(8500.0f, 11000.0f, 100.0f), FVector(15500.0f, 13000.0f, 100.0f), FVector(2000.0f, 17000.0f, 100.0f), FVector(-9000.0f, -19000.0f, 100.0f), FVector(5000.0f, -19000.0f, 100.0f)})
	{
		SpawnNPC(Position);
	}
}

void APortSoleilGameMode::Interact(APortSoleilCharacter* Character)
{
	if (!Character)
	{
		return;
	}
	APortSoleilVehicle* Nearest = nullptr;
	float BestDistance = 500.0f;
	for (TActorIterator<APortSoleilVehicle> It(GetWorld()); It; ++It)
	{
		const float Distance = FVector::Distance(Character->GetActorLocation(), It->GetActorLocation());
		if (Distance < BestDistance)
		{
			BestDistance = Distance;
			Nearest = *It;
		}
	}
	if (!Nearest)
	{
		return;
	}
	if (Nearest->AIDriver)
	{
		APortSoleilNPC* Driver = Nearest->AIDriver;
		Nearest->AIDriver = nullptr;
		Driver->SetActorHiddenInGame(false);
		Driver->SetActorEnableCollision(true);
		Driver->SetActorTickEnabled(true);
		Driver->SetActorLocation(Nearest->GetActorLocation() + FVector(0.0f, 250.0f, 0.0f));
	}
	Nearest->PlayerDriver = Character;
	Character->SetActorHiddenInGame(true);
	Character->SetActorEnableCollision(false);
	if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
	{
		Controller->UnPossess();
		Controller->Possess(Nearest);
	}
}

void APortSoleilGameMode::ExitVehicle(APortSoleilVehicle* Vehicle)
{
	if (!Vehicle || !Vehicle->PlayerDriver)
	{
		return;
	}
	APortSoleilCharacter* Character = Vehicle->PlayerDriver;
	Vehicle->PlayerDriver = nullptr;
	if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
	{
		Controller->UnPossess();
	}
	Character->SetActorHiddenInGame(false);
	Character->SetActorEnableCollision(true);
	Character->SetActorLocation(Vehicle->GetActorLocation() + FVector(0.0f, 250.0f, 0.0f));
	if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
	{
		Controller->Possess(Character);
	}
}

void APortSoleilGameMode::OnDroneDestroyed()
{
	++Kills;
	Money += 100;
}

void APortSoleilGameMode::OnNPCDestroyed()
{
	Money += 25;
}
